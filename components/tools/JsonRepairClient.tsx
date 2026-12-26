'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { closeTruncated, selVars } from './batch16AITools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { JsonRepairL10n } from '@/lib/i18n/tools-l10n/json-repair'

/** 字符串与括号配对感知地定位最外层 { ... } 或 [ ... ] 的起止位置。
 *  end === -1 表示根开括号未闭合(截断输出),调用方保留到串尾交给栈式补全。 */
function findRootSpan(s: string): { start: number; end: number } | null {
  const start = s.search(/[{[]/)
  if (start === -1) return null
  const stack: string[] = []
  let quote = ''
  let esc = false
  for (let i = start; i < s.length; i++) {
    const c = s[i]
    if (quote) {
      if (esc) esc = false
      else if (c === '\\') esc = true
      else if (c === quote) quote = ''
      continue
    }
    if (c === '"' || c === "'") { quote = c; continue }
    if (c === '{' || c === '[') { stack.push(c); continue }
    if (c === '}' || c === ']') {
      const want = stack[stack.length - 1]
      if ((c === '}' && want === '{') || (c === ']' && want === '[')) {
        stack.pop()
        if (stack.length === 0) return { start, end: i }
      }
    }
  }
  return { start, end: -1 }
}


const tui = makeRegistryTui({ 'json-repair': JsonRepairL10n })

// ══════════════ JSON Repair ══════════════

/** P-1 大输入防线:修复管线含十余次全文正则扫描 + 栈式补全 + 多次 JSON.parse,
 *  每次按键全量同步重算;超过 20 万字符(与文本工具家族同款阈值)直接跳过。 */
const JR_MAX_INPUT_CHARS = 200_000

/** 修复日志 → l10n key:引擎产出恒为英文原串(与 SSR 恒英文同构),渲染时按语种映射;
 *  未知串(如 JSON.parse 的浏览器报错)与字面量记号(undefined → null 等)原样透传。 */
const REPAIR_LOG_KEYS: Record<string, string> = {
  'Stripped markdown code fences': 'logFence',
  'Trimmed text outside the outermost { } or [ ]': 'logTrimmed',
  'Converted smart quotes to straight quotes': 'logSmartQuotes',
  'Removed control characters': 'logControlChars',
  'Quoted bare object keys': 'logBareKeys',
  'Converted single-quoted strings to double quotes': 'logSingleQuotes',
  'Removed trailing commas': 'logTrailingCommas',
  'Closed truncated brackets/strings': 'logClosed',
}

/** 修复启发式管线:每步记录日志;先纯字符级,再截断补全,最后 parse 验证 */
export function repairJson(input: string): { output: string; log: string[]; ok: boolean } {
  const log: string[] = []
  let s = input

  // 0) 已是合法 JSON:直接格式化返回,不再过启发式。否则两处误伤:
  //    字符串值里的单词 undefined 被静默改写成 null(数据损坏);两个
  //    撇号被单引号转换吞掉,合法负载反而报「无法解析」。合法输入必须原样通过。
  try {
    return { output: JSON.stringify(JSON.parse(s), null, 2), log, ok: true }
  } catch { /* 继续修复管线 */ }

  // 1) 剥离 markdown 围栏(容忍截断导致的未闭合围栏)
  const fenced = s.replace(/^\s*```[a-zA-Z0-9_+#.-]*[ \t]*\n?/, '').replace(/\n?```\s*$/, '')
  if (fenced !== s) {
    s = fenced
    log.push('Stripped markdown code fences')
  }

  // 2) 外边界按根括号配对提取:根对象未闭合时保留到串尾(交给第 9 步补全),
  //    绝不把内层 ] 或 } 误当外层结束而丢掉后面的字段。
  const rootSpan = findRootSpan(s)
  if (rootSpan) {
    const { start, end } = rootSpan
    const sliceEnd = end >= 0 ? end + 1 : s.length
    if (start > 0 || sliceEnd < s.length) {
      s = s.slice(start, sliceEnd)
      log.push('Trimmed text outside the outermost { } or [ ]')
    }
  }

  // 3) 智能引号 → 直引号
  if (/[\u201c\u201d\u201e\u00ab\u00bb]/.test(s)) {
    s = s.replace(/[\u201c\u201d\u201e\u00ab\u00bb]/g, '"')
    log.push('Converted smart quotes to straight quotes')
  }

  // 4) 控制字符(保留 \n \r \t)
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s)) {
    s = s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
    log.push('Removed control characters')
  }

  // 5) 未加引号的键:{ foo: 1 } → { "foo": 1 }
  const unquotedKeys = /([{,]\s*)([A-Za-z_$][\w$]*)(\s*:)/g
  if (unquotedKeys.test(s)) {
    s = s.replace(unquotedKeys, '$1"$2"$3')
    log.push('Quoted bare object keys')
  }

  // 6) 单引号字符串 → 双引号
  const singleRe = /'(?:[^'\n]|\\.)*'/
  if (singleRe.test(s)) {
    s = s.replace(new RegExp(singleRe.source, 'g'), (m) => '"' + m.slice(1, -1).replace(/"/g, '\"') + '"')
    log.push("Converted single-quoted strings to double quotes")
  }

  // 7) 尾逗号:, } 或 ,] 前(含空白)
  const trailing = /,\s*([}\]])/g
  if (trailing.test(s)) {
    s = s.replace(trailing, '$1')
    log.push('Removed trailing commas')
  }

  // 8) JS 字面量 → JSON
  if (/\bundefined\b/.test(s)) { s = s.replace(/\bundefined\b/g, 'null'); log.push('undefined → null') }
  if (/:\s*NaN/.test(s)) { s = s.replace(/:\s*NaN/g, ': 0'); log.push('NaN → 0') }
  if (/:\s*-?Infinity/.test(s)) { s = s.replace(/:\s*-?Infinity/g, ': 0'); log.push('Infinity → 0') }

  // 9) 截断补全:栈式扫描字符串外的未闭合括号,同时关掉未终结的字符串
  try {
    JSON.parse(s)
  } catch {
    const closed = closeTruncated(s)
    if (closed !== s) {
      s = closed
      log.push('Closed truncated brackets/strings')
    }
  }

  try {
    const parsed = JSON.parse(s)
    return { output: JSON.stringify(parsed, null, 2), log, ok: true }
  } catch (e) {
    return { output: '', log: [...log, (e as Error).message], ok: false }
  }
}

export function JsonRepairClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('json-repair', locale, key, fb)
  const logLabel = (msg: string) => {
    const key = REPAIR_LOG_KEYS[msg]
    return key ? L(key, msg) : msg
  }
  const sample = getCalculatorSample('json-repair')
  const [input, setInput] = useState(sample?.input ?? '')

  // P-1:超阈值跳过修复重算,走告警通道(数字跟随应用语言)
  const numberLocale = locale === 'en' ? 'en-US' : locale
  const tooLarge = input.length > JR_MAX_INPUT_CHARS
  const result = useMemo(() => (!input.trim() || tooLarge ? null : repairJson(input)), [input, tooLarge])

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="jr-in" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Broken JSON')}</label>
          {sample && <button type="button" onClick={() => setInput(sample.input ?? '')} className="btn btn-secondary px-3 py-1.5 text-xs">{L('loadSample', 'Load Sample')}</button>}
        </div>
        <textarea id="jr-in" value={input} onChange={(e) => setInput(e.target.value)} rows={7} spellCheck={false}
          placeholder={String.raw`{ "name": "Ada", tags: ['math',}`}
          className="w-full rounded-lg border p-4 font-mono text-xs outline-none transition focus:ring-2" style={selVars} />
      </div>

      {tooLarge && (
        <p role="alert" className="rounded-lg border-2 border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
          ⚠️ {L('inputTooLarge', 'Input exceeds {n} characters — repair is skipped to keep typing responsive. Trim or split the input.')
            .replace('{n}', JR_MAX_INPUT_CHARS.toLocaleString(numberLocale))}
        </p>
      )}

      {!tooLarge && result && (result.ok ? (
        <div role="status" aria-live="polite" className="space-y-3">
          {result.log.length > 0 && (
            <div className="rounded-lg border p-3" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))' }}>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide" style={{ color: 'rgb(var(--text-subtle))' }}>{L('repairsApplied', 'Repairs applied')}</div>
              <ul className="list-inside list-disc space-y-0.5 text-xs" style={{ color: 'rgb(var(--text-muted))' }}>
                {result.log.map((r, i) => <li key={i}>{logLabel(r)}</li>)}
              </ul>
            </div>
          )}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('validJson', 'Valid JSON')}</span>
            </div>
            <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{result.output}</pre>
          </div>
          <ResultActions summary={result.output} filename="repaired.json" downloadContent={result.output} mime="application/json;charset=utf-8;" copyLabel={L('copyJson', 'Copy JSON')} />
        </div>
      ) : (
        <div role="alert" className="space-y-2">
          <p className="rounded-lg border-2 border-amber-200 bg-amber-50 p-4 text-sm text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
            &#9888; {L('stillBroken', 'Still unparseable after repairs — the error below tells you where:')}
          </p>
          <p className="rounded-lg border p-3 font-mono text-xs" style={{ borderColor: 'rgb(var(--border))', color: 'rgb(var(--text-muted))' }}>
            {result.log[result.log.length - 1]}
          </p>
          {result.log.length > 1 && (
            <p className="text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>{L('appliedAnyway', 'Repairs attempted before failing:')} {result.log.slice(0, -1).map(logLabel).join(' / ')}</p>
          )}
        </div>
      ))}
      <CalculatorNote>{L('note', 'Handles the classic LLM failure modes: markdown fences, trailing commas, single quotes, bare keys, smart quotes, and truncated output from token limits. Deeply malformed input fails loudly with the parser position instead of guessing.')}</CalculatorNote>
    </div>
  )
}
