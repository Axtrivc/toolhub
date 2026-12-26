'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { fmtNum } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { CONTEXT_MODELS } from '@/lib/model-pricing'
import { selVars } from './batch15Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { ContextWindowCheckerL10n } from '@/lib/i18n/tools-l10n/context-window-checker'
import { CalculatorField } from '@/components/calculator/CalculatorField'

// ── 上下文窗口检查器 ──
// 模型窗口表不再硬编码:直接派生自 lib/model-pricing.ts 的 CONTEXT_MODELS
// (峰/谷价条目已归并,按窗口降序),与成本计算器共用同一数据源。

/** 非科学计数法百分比:极小占比显示 <0.01%,其余保留最多两位小数。 */
function formatWindowPct(pct: number): string {
  if (!Number.isFinite(pct) || pct <= 0) return '0%'
  if (pct < 0.01) return '<0.01%'
  return `${pct.toFixed(2).replace(/\.?0+$/, '')}%`
}


const tui = makeRegistryTui({ 'context-window-checker': ContextWindowCheckerL10n })

// ── 上下文窗口检查器 ──
// 模型窗口表不再硬编码:直接派生自 lib/model-pricing.ts 的 CONTEXT_MODELS
// (峰/谷价条目已归并,按窗口降序),与成本计算器共用同一数据源。

/** 粗估 token 数:英文 ≈ chars/4;含 CJK 时每个 CJK 字符按 ~1.1 token */
function estimateTokens(text: string): number {
  let ascii = 0
  let cjk = 0
  for (const ch of text) {
    const cp = ch.codePointAt(0)!
    if (cp > 0x2e80) cjk++
    else ascii++
  }
  return Math.ceil(ascii / 4 + cjk * 1.1)
}

export function ContextWindowCheckerClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('context-window-checker', locale, key, fb)
  const [text, setText] = useState('')

  const tokens = useMemo(() => (text ? estimateTokens(text) : 0), [text])

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="cw-text" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Paste your prompt / document')}</label>
        <textarea id="cw-text" value={text} onChange={(e) => setText(e.target.value)} rows={8} spellCheck={false}
          placeholder={L('placeholder', 'Paste the text you plan to send…')}
          className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
          style={selVars} />
        <p className="mt-1 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
          {L('estimate', '≈ {n} tokens · {c} characters').replace('{n}', tokens.toLocaleString('en-US')).replace('{c}', [...text].length.toLocaleString('en-US'))}
        </p>
      </div>

      <div role="status" aria-live="polite" className="space-y-3">
        {CONTEXT_MODELS.map(({ id, label, ctx }) => {
          const pct = Math.min((tokens / ctx) * 100, 100)
          const fit = tokens <= ctx
          return (
            <div key={id} className="rounded-lg border p-3" style={{ borderColor: 'rgb(var(--border))' }}>
              <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                <span style={{ color: 'rgb(var(--text))' }}>{label}</span>
                <span className={`font-mono text-xs ${fit ? '' : 'text-red-600 dark:text-red-400'}`} style={fit ? { color: 'rgb(var(--text-faint))' } : undefined}>
                  {fit ? `${formatWindowPct(pct)} ${L('ofWindow', 'of window')}` : L('exceeds', `exceeds by ${'{}'}`).replace('{}', (tokens - ctx).toLocaleString('en-US'))}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }} role="img" aria-label={`${label}: ${Math.round(pct)}%`}>
                <div
                  className={`h-full rounded-full transition-all motion-reduce:transition-none ${pct > 90 ? 'bg-red-500' : pct > 60 ? 'bg-amber-500' : 'bg-green-500'}`}
                  style={{ width: `${Math.max(pct, tokens > 0 ? 1.5 : 0)}%` }}
                />
              </div>
              <div className="mt-1 font-mono text-[10px]" style={{ color: 'rgb(var(--text-subtle))' }}>
                {tokens.toLocaleString('en-US')} / {ctx.toLocaleString('en-US')} · {L('headroom', 'headroom')} {(Math.max(0, ctx - tokens)).toLocaleString('en-US')}
              </div>
            </div>
          )
        })}
      </div>
      <CalculatorNote>{L('note', '📏 Token counts are close estimates (chars÷4 for Latin text, ~1.1 per CJK char) — treat 5% margins as noise. Fill percentages below 0.01% display as <0.01% (plain decimals, never scientific notation). Model windows checked 2026-12.')}</CalculatorNote>
    </div>
  )
}
