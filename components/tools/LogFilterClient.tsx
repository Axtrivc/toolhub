'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { selVars } from './batch12bTools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { LogFilterToolL10n } from '@/lib/i18n/tools-l10n/log-filter-tool'

const tui = makeRegistryTui({ 'log-filter-tool': LogFilterToolL10n })

// ── 日志过滤 ──
const LOG_LEVELS = ['ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE'] as const

// P-1 大日志粘贴防线:超长输入截断后再过滤(regex-tester 50k / line-diff 100k 同族惯例),
// 防止超大粘贴把每击键的逐行正则扫描放大成卡顿;原始文本保留,可继续删字恢复。
const MAX_LOG_CHARS = 100_000

export function LogFilterClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('log-filter-tool', locale, key, fb)
  const [logs, setLogs] = useState('')
  const [include, setInclude] = useState('')
  const [exclude, setExclude] = useState('')
  const [level, setLevel] = useState<string>('')
  const [useRegex, setUseRegex] = useState(false)
  // 实际参与过滤的文本:截断到上限(regex-tester 的 safeText 同款模式)
  const safeLogs = logs.length > MAX_LOG_CHARS ? logs.slice(0, MAX_LOG_CHARS) : logs
  // 正则合法性作为派生值随 memo 返回,不再用 setState 写回
  // (渲染期 setState 属反模式;且原先清空全部过滤条件后 ⚠️ 会残留不消失)
  const result = useMemo(() => {
    const lines = safeLogs.split(/\r?\n/)
    if (!include.trim() && !exclude.trim() && !level) {
      return { out: safeLogs, matched: lines.filter((l) => l.trim()).length, total: lines.filter((l) => l.trim()).length, invalid: false }
    }
    let re: RegExp | null = null
    let reEx: RegExp | null = null
    try {
      if (useRegex && include.trim()) re = new RegExp(include, 'i')
      if (useRegex && exclude.trim()) reEx = new RegExp(exclude, 'i')
    } catch {
      return { out: '', matched: 0, total: lines.length, invalid: true }
    }
    const inc = include.trim().toLowerCase()
    const exc = exclude.trim().toLowerCase()
    const filtered = lines.filter((line) => {
      if (level && !new RegExp(`\\b${level}\\b`, 'i').test(line)) return false
      if (inc || re) {
        const hit = re ? re.test(line) : line.toLowerCase().includes(inc)
        if (!hit) return false
      }
      if (exc || reEx) {
        const bad = reEx ? reEx.test(line) : line.toLowerCase().includes(exc)
        if (bad) return false
      }
      return true
    })
    return { out: filtered.join('\n'), matched: filtered.length, total: lines.filter((l) => l.trim()).length, invalid: false }
  }, [safeLogs, include, exclude, level, useRegex])

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="lf-in" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Paste your logs')}</label>
        <textarea id="lf-in" value={logs} onChange={(e) => setLogs(e.target.value)} rows={10} spellCheck={false}
          placeholder={'2025-08-25 10:14:02 INFO  Request served in 42ms\n2025-08-25 10:14:05 ERROR DB timeout on /api/users'}
          className="w-full rounded-lg border p-4 font-mono text-xs outline-none transition focus:ring-2"
          style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorField id="lf-inc" type="text" label={L('includeLabel', 'Include (keyword or regex)')} value={include} onChange={setInclude} placeholder="error|timeout" />
        <CalculatorField id="lf-exc" type="text" label={L('excludeLabel', 'Exclude')} value={exclude} onChange={setExclude} placeholder="healthcheck" />
        <div>
          <label htmlFor="lf-level" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('levelLabel', 'Log level')}</label>
          <select id="lf-level" value={level} onChange={(e) => setLevel(e.target.value)}
            className="w-full rounded-lg border p-3 shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200" style={selVars}>
            <option value="">{L('allLevels', 'All levels')}</option>
            {LOG_LEVELS.map((lv) => <option key={lv} value={lv}>{lv}</option>)}
          </select>
        </div>
        <label className="flex items-end pb-3">
          <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)}
            className="mr-2 h-4 w-4 rounded border-slate-300 text-brand-600 dark:border-slate-600" />
          <span className="text-sm" style={{ color: 'rgb(var(--text-muted))' }}>{L('regexToggle', 'Treat patterns as regex')}</span>
        </label>
      </div>

      {result.invalid && (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">
          ⚠️ {L('invalidRegex', 'Invalid regular expression')}
        </p>
      )}
      {logs.length > MAX_LOG_CHARS && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
          ⚠️ {L('truncateNotice', 'Log exceeds the {n}-character limit — only the beginning is filtered.').replace('{n}', MAX_LOG_CHARS.toLocaleString('en-US'))}
        </p>
      )}
      {logs && result.matched === 0 && !result.invalid && (
        <p className="text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>{L('noLines', 'No lines match the current filters.')}</p>
      )}
      {result.out && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            {/* aria-live 只挂计数行:结果区随击键实时刷新,播报整段输出会逐键刷屏 */}
            <span role="status" aria-live="polite" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
              {L('matchedN', '{m} of {t} lines').replace('{m}', String(result.matched)).replace('{t}', String(result.total))}
            </span>
            <CopyButton value={result.out} />
          </div>
          <pre data-code-output className="max-h-96 overflow-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap"
            style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{result.out}</pre>
        </div>
      )}
      <CalculatorNote>{L('note', '🔒 Filtering runs entirely client-side — paste production logs without fear. Level match is word-boundary exact (WARN matches WARN, not WARNING).')}</CalculatorNote>
    </div>
  )
}
