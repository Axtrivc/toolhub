'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { LineDiffCheckerL10n } from '@/lib/i18n/tools-l10n/line-diff-checker'

const tui = makeRegistryTui({ 'line-diff-checker': LineDiffCheckerL10n })

// ── 行级文本 Diff ──
export function LineDiffCheckerClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('line-diff-checker', locale, key, fb)
  const sample = getCalculatorSample('line-diff-checker')
  const [a, setA] = useState(sample?.left ?? 'The quick brown fox\njumps over\nthe lazy dog.')
  const [b, setB] = useState(sample?.right ?? 'The quick brown fox\nleaps over\nthe lazy dog.\nAmazingly.')

  const result = useMemo(() => {
    if (a.length > 100_000 || b.length > 100_000) {
      return { lines: [] as { type: string; text: string }[], added: 0, removed: 0, tooLong: true }
    }
    const al = a.split(/\r?\n/)
    const bl = b.split(/\r?\n/)
    // LCS 经典 DP(行数上限 ~2000 保证 O(n²) 可控)
    if (al.length > 2000 || bl.length > 2000) {
      return { lines: [] as { type: string; text: string }[], added: 0, removed: 0, tooLong: true }
    }
    const n = al.length
    const m = bl.length
    const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i][j] = al[i] === bl[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
      }
    }
    const lines: { type: string; text: string }[] = []
    let i = 0
    let j = 0
    let added = 0
    let removed = 0
    while (i < n && j < m) {
      if (al[i] === bl[j]) {
        lines.push({ type: 'same', text: al[i] })
        i++
        j++
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        lines.push({ type: 'removed', text: al[i++] })
        removed++
      } else {
        lines.push({ type: 'added', text: bl[j++] })
        added++
      }
    }
    while (i < n) { lines.push({ type: 'removed', text: al[i++] }); removed++ }
    while (j < m) { lines.push({ type: 'added', text: bl[j++] }); added++ }
    return { lines, added, removed, tooLong: false }
  }, [a, b])

  const rowCls = (type: string) =>
    type === 'added'
      ? 'bg-green-50 dark:bg-green-950/30'
      : type === 'removed'
        ? 'bg-red-50 dark:bg-red-950/30'
        : ''
  const sign = (type: string) => (type === 'added' ? '+ ' : type === 'removed' ? '− ' : '  ')

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="ld-a" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('versionA', 'Original text')}</label>
          <textarea id="ld-a" value={a} onChange={(e) => setA(e.target.value)} rows={8}
            className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
        </div>
        <div>
          <label htmlFor="ld-b" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('versionB', 'Changed text')}</label>
          <textarea id="ld-b" value={b} onChange={(e) => setB(e.target.value)} rows={8}
            className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
        </div>
      </div>

      {result.tooLong ? (
        <p role="alert" className="rounded-lg border-2 p-4 text-sm"
          style={{ borderColor: 'rgb(253 230 138)', backgroundColor: 'rgb(254 249 195 / 0.4)', color: 'rgb(var(--text))' }}>
          {L('tooLong', '⚠️ Text exceeds the supported size (100k characters or 2000 lines per side). Trim the input to compare.')}
        </p>
      ) : (
        <>
          <div className="flex gap-4 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
            <span className="text-green-600 dark:text-green-400">+{result.added} {L('addedN', 'added')}</span>
            <span className="text-red-600 dark:text-red-400">−{result.removed} {L('removedN', 'removed')}</span>
          </div>
          <div role="status" aria-live="polite" className="overflow-hidden rounded-lg border border-border bg-card">
            {result.lines.map((ln, idx) => (
              <div key={idx} className={`flex gap-3 px-4 py-1 font-mono text-xs ${rowCls(ln.type)}`}>
                <span aria-hidden="true" className="shrink-0 select-none whitespace-pre" style={{ color: 'rgb(var(--text-subtle))' }}>{sign(ln.type)}</span>
                <span className="whitespace-pre-wrap break-all" style={{ color: 'rgb(var(--text))' }}>{ln.text || ' '}</span>
              </div>
            ))}
            {result.lines.length === 0 && (
              <p className="px-4 py-3 text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>—</p>
            )}
          </div>
          <CopyButton
            value={result.lines.map((ln) => `${sign(ln.type)}${ln.text}`).join('\n')}
            disabled={!result.lines.length}
          />
        </>
      )}
      <CalculatorNote>{L('note', '📐 Comparison uses the longest-common-subsequence algorithm — the same approach behind git diff. Empty lines participate in the comparison.')}</CalculatorNote>
    </div>
  )
}
