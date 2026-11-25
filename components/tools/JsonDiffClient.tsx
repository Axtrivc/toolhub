'use client'

import { useEffect, useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { JsonDiffL10n } from '@/lib/i18n/tools-l10n/json-diff'

const tui = makeRegistryTui({ 'json-diff': JsonDiffL10n })

// ── JSON Diff ──
type JsonValue = unknown

/** P-1 大输入防线(与 line-diff 的 100k 先例对齐):每侧超限不同步 parse/diff */
const JSON_DIFF_INPUT_LIMIT = 100_000

/** P-2 渲染上限:差异行数无上限时表格会拖垮 DOM,仅截断展示(导出仍取全量) */
const JSON_DIFF_ROWS_SHOWN = 1_000

/** 结构化 diff:返回 [path, kind, oldVal?, newVal?] 列表;kind: added|removed|changed */
function diffJson(a: JsonValue, b: JsonValue, path: string, out: [string, string, string, string][]): void {
  const show = (x: JsonValue) => (typeof x === 'string' ? `"${x}"` : JSON.stringify(x) ?? String(x))
  if (JSON.stringify(a) === JSON.stringify(b)) return
  const bothObj = a !== null && b !== null && typeof a === 'object' && typeof b === 'object'
    && !Array.isArray(a) === !Array.isArray(b)
  if (bothObj) {
    const ao = a as Record<string, JsonValue>
    const bo = b as Record<string, JsonValue>
    for (const k of Object.keys(ao)) {
      if (!(k in bo)) out.push([`${path}.${k}`, 'removed', show(ao[k]), ''])
      else diffJson(ao[k], bo[k], `${path}.${k}`, out)
    }
    for (const k of Object.keys(bo)) {
      if (!(k in ao)) out.push([`${path}.${k}`, 'added', '', show(bo[k])])
    }
    return
  }
  out.push([path || '(root)', 'changed', show(a), show(b)])
}

export function JsonDiffClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('json-diff', locale, key, fb)
  const sample = getCalculatorSample('json-diff')
  const [left, setLeft] = useState(sample?.left ?? '{\n  "name": "Ada",\n  "age": 36,\n  "langs": ["en", "de"]\n}')
  const [right, setRight] = useState(sample?.right ?? '{\n  "name": "Ada",\n  "age": 37,\n  "langs": ["en", "fr"],\n  "admin": true\n}')

  const { rows, error, tooLong } = useMemo(() => {
    if (left.length > JSON_DIFF_INPUT_LIMIT || right.length > JSON_DIFF_INPUT_LIMIT) {
      return { rows: [] as [string, string, string, string][], error: '', tooLong: true }
    }
    try {
      const a = JSON.parse(left) as JsonValue
      const b = JSON.parse(right) as JsonValue
      const out: [string, string, string, string][] = []
      diffJson(a, b, '', out)
      return { rows: out, error: '', tooLong: false }
    } catch (e) {
      return { rows: [], error: (e as Error).message, tooLong: false }
    }
  }, [left, right])

  // D1 报错时机:JSON 粘贴/补写常分几步完成,输到一半就红字太吵。
  // diff 本身保持即时(合法即出结果),仅错误横幅延迟 ~700ms 显示;
  // 持续输入不断重置计时器,停顿才出现,恢复合法立即消失
  const [shownError, setShownError] = useState('')
  useEffect(() => {
    if (!error) { setShownError(''); return }
    const id = setTimeout(() => setShownError(error), 700)
    return () => clearTimeout(id)
  }, [error])

  const taCls =
    'w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2'

  const summaryText = rows.length === 0 && !error ? L('identical', '✓ The two documents are structurally identical') : ''

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="jd-left" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('original', 'Original JSON')}</label>
          <textarea id="jd-left" value={left} onChange={(e) => setLeft(e.target.value)} rows={8}
            spellCheck={false} className={taCls}
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
        </div>
        <div>
          <label htmlFor="jd-right" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('compared', 'Compared JSON')}</label>
          <textarea id="jd-right" value={right} onChange={(e) => setRight(e.target.value)} rows={8}
            spellCheck={false} className={taCls}
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
        </div>
      </div>

      {shownError && (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-4 font-mono text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">
          ⚠️ {shownError}
        </p>
      )}
      {tooLong && (
        <p role="alert" className="rounded-lg border-2 p-4 text-sm"
          style={{ borderColor: 'rgb(253 230 138)', backgroundColor: 'rgb(254 249 195 / 0.4)', color: 'rgb(var(--text))' }}>
          {L('tooLong', '⚠️ Input exceeds the supported size (100,000 characters per side). Trim both documents to compare.')}
        </p>
      )}
      {!error && !tooLong && (
        <>
          {rows.length === 0 ? (
            <p role="status" aria-live="polite" className="rounded-lg border-2 border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-800/60 dark:bg-green-950/30 dark:text-green-300">
              {L('identical', '✓ The two documents are structurally identical')}
            </p>
          ) : (
            <div role="status" aria-live="polite" className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))' }}>
                    <th scope="col" className="px-4 py-2 font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('thPath', 'Path')}</th>
                    <th scope="col" className="px-4 py-2 font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('thChange', 'Change')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, JSON_DIFF_ROWS_SHOWN).map(([path, kind, oldV, newV], i) => (
                    <tr key={`${path}-${i}`} className="border-b last:border-b-0" style={{ borderColor: 'rgb(var(--border))' }}>
                      <td className="px-4 py-2 font-mono text-xs break-all" style={{ color: 'rgb(var(--text))' }}>{path}</td>
                      <td className="px-4 py-2 font-mono text-xs break-all">
                        {kind === 'added' && <span className="text-green-600 dark:text-green-400">+ {newV}</span>}
                        {kind === 'removed' && <span className="text-red-600 dark:text-red-400">− {oldV}</span>}
                        {kind === 'changed' && (
                          <span className="text-amber-600 dark:text-amber-400">
                            {oldV} → {newV}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > JSON_DIFF_ROWS_SHOWN && (
                <p className="px-4 py-3 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
                  {L('moreDifferences', '+{n} more differences not shown — trim the input or narrow the change set to see the rest.')
                    .replace('{n}', (rows.length - JSON_DIFF_ROWS_SHOWN).toLocaleString('en-US'))}
                  {' '}
                  {L('exportFull', 'Copy Summary / download always include every difference.')}
                </p>
              )}
            </div>
          )}
        </>
      )}
      <ResultActions
        summary={summaryText || `${rows.length} difference(s):\n${rows.map(([p, k, o, n]) => `${k === 'added' ? '+' : k === 'removed' ? '-' : '~'} ${p}: ${k === 'added' ? n : k === 'removed' ? o : `${o} → ${n}`}`).join('\n')}`}
        filename="json-diff.txt"
        downloadContent={summaryText || `${rows.map(([p, k, o, n]) => `${k}\t${p}\t${o}\t${n}`).join('\n')}`}
        copyLabel={L('copySummary', 'Copy Summary')}
      />
      <CalculatorNote>{L('note', '🔍 Comparison is structural: object key order does not matter, but array order does. Values are compared deep-equal after JSON parsing.')}</CalculatorNote>
    </div>
  )
}
