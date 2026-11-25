'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { selVars } from './batch17AITools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { CsvToFinetuneJsonlL10n } from '@/lib/i18n/tools-l10n/csv-to-finetune-jsonl'

const tui = makeRegistryTui({ 'csv-to-finetune-jsonl': CsvToFinetuneJsonlL10n })

// P-1 大输入防线(csv-to-finetune):逐字符 CSV 状态机 + 每行 JSON.stringify,
// 每次按键全量重算;超过 20 万字符(与文本工具家族同款阈值)直接跳过解析
const CF_MAX_INPUT_CHARS = 200_000

// ── CSV → 微调 JSONL ──
function parseCsvSimple(text: string, delim: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cur = ''
  let inQ = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++ } else inQ = false
      } else cur += c
    } else if (c === '"') inQ = true
    else if (c === delim) { row.push(cur); cur = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cur); rows.push(row); row = []; cur = ''
    } else cur += c
  }
  if (cur !== '' || row.length > 0) { row.push(cur); rows.push(row) }
  return rows
}

export function CsvToFinetuneClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('csv-to-finetune-jsonl', locale, key, fb)
  const sample = getCalculatorSample('csv-to-finetune-jsonl')
  const [csv, setCsv] = useState(sample?.csv ?? '')
  const [sysCol, setSysCol] = useState('')
  const [userCol, setUserCol] = useState('prompt')
  const [assistantCol, setAssistantCol] = useState('completion')

  // P-1 大输入防线:超过阈值跳过解析,走告警通道(数字跟随应用语言)
  const numberLocale = locale === 'en' ? 'en-US' : locale
  const tooLarge = csv.length > CF_MAX_INPUT_CHARS

  const result = useMemo(() => {
    if (!csv.trim() || tooLarge) return { jsonl: '', headers: [] as string[], errors: [] as string[], count: 0 }
    const rows = parseCsvSimple(csv, ',')
    if (rows.length < 2) return { jsonl: '', headers: [], errors: [L('needHeaderRow', 'Need a header row plus at least one data row')], count: 0 }
    const headers = rows[0].map((h) => h.trim())
    const uIdx = headers.indexOf(userCol.trim())
    const aIdx = headers.indexOf(assistantCol.trim())
    const sIdx = sysCol.trim() ? headers.indexOf(sysCol.trim()) : -1
    const errors: string[] = []
    if (uIdx < 0) errors.push(L('errUserCol', 'User column not found in header'))
    if (aIdx < 0) errors.push(L('errAssistantCol', 'Assistant column not found in header'))
    if (sysCol.trim() && sIdx < 0) errors.push(L('errSysCol', 'System column not found in header'))
    if (errors.length || uIdx < 0 || aIdx < 0) return { jsonl: '', headers, errors, count: 0 }
    const lines: string[] = []
    rows.slice(1).forEach((r, i) => {
      if (!r[uIdx]?.trim() && !r[aIdx]?.trim()) return // 跳过全空行
      const messages: Array<{ role: string; content: string }> = []
      if (sIdx >= 0 && r[sIdx]?.trim()) messages.push({ role: 'system', content: r[sIdx] })
      messages.push({ role: 'user', content: r[uIdx] ?? '' })
      messages.push({ role: 'assistant', content: r[aIdx] ?? '' })
      lines.push(JSON.stringify({ messages }))
      if (!r[aIdx]?.trim()) errors.push(L('rowNoAssistant', 'Row {n}: empty assistant content').replace('{n}', String(i + 2)))
    })
    return { jsonl: lines.join('\n'), headers, errors, count: lines.length }
    // locale 进依赖:i18n 错误文案在切换语言后立即跟随(纯重算,无行为风险)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [csv, sysCol, userCol, assistantCol, locale, tooLarge])

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="cf-csv" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('csvLabel', 'CSV (with header row)')}</label>
          {sample && <button type="button" onClick={() => setCsv(sample.csv ?? '')} className="btn btn-secondary px-3 py-1.5 text-xs">{L('loadSample', 'Load Sample')}</button>}
        </div>
        <textarea id="cf-csv" value={csv} onChange={(e) => setCsv(e.target.value)} rows={7} spellCheck={false}
          placeholder={'prompt,completion\n"Explain closures","They capture..."'}
          className="w-full rounded-lg border p-4 font-mono text-xs outline-none transition focus:ring-2" style={selVars} />
      </div>

      {tooLarge && (
        <p role="alert" className="rounded-lg border-2 border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
          ⚠️ {L('inputTooLarge', 'Input exceeds {n} characters — conversion is skipped to keep typing responsive. Trim or split the CSV.')
            .replace('{n}', CF_MAX_INPUT_CHARS.toLocaleString(numberLocale))}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-3" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorField id="cf-sys" type="text" label={L('sysColLabel', 'System column (optional)')} value={sysCol} onChange={setSysCol} placeholder="system" />
        <CalculatorField id="cf-user" type="text" label={L('userColLabel', 'User column')} value={userCol} onChange={setUserCol} placeholder="prompt" />
        <CalculatorField id="cf-assist" type="text" label={L('assistantColLabel', 'Assistant column')} value={assistantCol} onChange={setAssistantCol} placeholder="completion" />
      </div>

      {result.errors.length > 0 && (
        <p role="alert" className="rounded-lg border-2 border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
          ⚠️ {result.errors.slice(0, 3).join(' · ')}{result.errors.length > 3 ? ` (+${result.errors.length - 3})` : ''}
        </p>
      )}

      {result.jsonl && (
        <div role="status" aria-live="polite">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
              JSONL · {result.count} {L('examples', 'examples')}
            </span>
            <CopyButton value={result.jsonl} />
          </div>
          <pre data-code-output className="max-h-72 overflow-auto rounded-lg border p-4 font-mono text-xs whitespace-pre" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{result.jsonl}</pre>
        </div>
      )}
      {result.jsonl && (
        <ResultActions summary={`${result.count} examples`} filename="finetune.jsonl" downloadContent={result.jsonl} mime="application/jsonl;charset=utf-8;" copyLabel={L('copyJsonl', 'Copy JSONL')} />
      )}
      <CalculatorNote>{L('note', '📚 Output is the chat-messages JSONL the OpenAI fine-tuning API expects. Rows with empty assistant cells are flagged (not dropped) so you can fix the source. Quotes and commas inside cells are handled per RFC 4180.')}</CalculatorNote>
    </div>
  )
}
