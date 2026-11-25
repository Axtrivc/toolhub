'use client'

import { useEffect, useState } from 'react'
import { CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { KeycodeInfoL10n } from '@/lib/i18n/tools-l10n/keycode-info'

const tui = makeRegistryTui({ 'keycode-info': KeycodeInfoL10n })

/**
 * 第十二批:2025-08 新增第三批(自定义 client)
 * Keycode / MIME lookup / XML formatter / Markdown TOC / Log filter
 * ASCII table / Screen time / Reading level / HMAC
 */

// ── 键盘事件测试器 ──
export function KeycodeInfoClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('keycode-info', locale, key, fb)
  const [last, setLast] = useState<KeyboardEvent | null>(null)
  const [history, setHistory] = useState<string[]>([])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // 只拦截会滚动页面/触发浏览器行为的导航键;修饰键单按也记录
      if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Space'].includes(e.key)) {
        e.preventDefault()
      }
      setLast(e)
      setHistory((h) => [`${e.key} · ${e.code} · ${e.keyCode}`, ...h].slice(0, 8))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const rows: Array<[string, string]> = last
    ? [
        ['event.key', String(last.key)],
        ['event.code', String(last.code)],
        ['keyCode (legacy)', String(last.keyCode)],
        ['modifiers', [
          last.ctrlKey && 'Ctrl', last.metaKey && 'Meta/Cmd',
          last.shiftKey && 'Shift', last.altKey && 'Alt',
        ].filter(Boolean).join(' + ') || L('noneMod', 'none')],
        ['repeat', last.repeat ? 'true' : 'false'],
      ]
    : []

  return (
    <div className="space-y-5">
      <div
        tabIndex={0}
        role="region"
        aria-label={L('pressArea', 'Press any key here')}
        className="flex min-h-36 cursor-text items-center justify-center rounded-xl border-2 border-dashed p-6 text-center outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:focus:ring-brand-500/30"
        style={{ borderColor: 'rgb(var(--border-strong))' }}
      >
        <div>
          <div className="text-4xl font-bold" style={{ color: 'rgb(var(--text))' }}>
            {last ? String(last.key) : L('pressPrompt', 'Click here, then press any key')}
          </div>
          {last && <div className="mt-1 font-mono text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>{String(last.code)}</div>}
        </div>
      </div>

      {rows.length > 0 && (
        <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {rows.map(([k, val]) => (
            <ResultCard key={k} label={k} value={val} highlight={k === 'event.key'} />
          ))}
        </div>
      )}

      {history.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('recentKeys', 'Recent keys')}</span>
            {/* A3:-my-1 抵消 padding 增量,触控高度补到 ~32px(与 makeTextTool 的 Clear 同款) */}
            <button type="button" onClick={() => setHistory([])} className="-my-1 rounded-md px-2 py-1.5 text-xs text-muted-ink hover:text-red-500 dark:text-muted-ink">
              {L('clearHistory', 'Clear')}
            </button>
          </div>
          <ul className="overflow-hidden rounded-lg border border-border bg-card font-mono text-xs">
            {history.map((line, i) => (
              <li key={`${line}-${i}`} className="border-b px-4 py-2 last:border-b-0" style={{ borderColor: 'rgb(var(--border))', color: 'rgb(var(--text))' }}>
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}
      <CalculatorNote>{L('note', '⌨️ event.key is what you should match in modern code ("a", "Enter"); event.code is the physical key regardless of layout (KeyA); keyCode exists only for legacy support.')}</CalculatorNote>
    </div>
  )
}
