'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ResultCard, CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { fmtNum } from '@/lib/format'
import { BpmTapCounterL10n } from '@/lib/i18n/tools-l10n/bpm-tap-counter'
import { selectStyle } from './batch33Tools.shared'

// ══════════════════ BPM Tap Counter(自定义)══════════════════

const STABILITY_TIERS = [
  { max: 0.02, key: 'stLocked', fb: 'locked', color: 'var(--positive-text)' },
  { max: 0.05, key: 'stSteady', fb: 'steady', color: 'rgb(var(--primary))' },
  { max: 0.12, key: 'stLoose', fb: 'loose', color: 'var(--warning-text)' },
  { max: Infinity, key: 'stUneven', fb: 'uneven', color: 'var(--negative-text)' },
] as const

export function BpmTapCounterClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(BpmTapCounterL10n, locale, key, fb)

  const [taps, setTaps] = useState<number[]>([])

  const tap = useCallback(() => {
    const t = typeof performance !== 'undefined' ? performance.now() : Date.now()
    setTaps((prev) => {
      const last = prev[prev.length - 1]
      // 间隔超过 3s:视为重新开始(上一次会话已过时)
      if (last !== undefined && t - last > 3000) return [t]
      return [...prev, t]
    })
  }, [])

  // 键盘 T 键点按(挂载后才挂 listener,SSR 安全)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      const target = e.target as HTMLElement | null
      // 输入框/选择框里打字不触发
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return
      if (e.key === 't' || e.key === 'T') tap()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tap])

  const stats = useMemo(() => {
    const recent = taps.slice(-9) // 滑窗:最近 9 次点按 → 8 个间隔
    if (recent.length < 2) return null
    const intervals: number[] = []
    for (let i = 1; i < recent.length; i++) intervals.push(recent[i] - recent[i - 1])
    const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length
    const variance = intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length
    const cv = Math.sqrt(variance) / mean
    const tier = STABILITY_TIERS.find((t) => cv <= t.max) ?? STABILITY_TIERS[STABILITY_TIERS.length - 1]
    return { bpm: 60000 / mean, mean, cv, tier, count: taps.length }
  }, [taps])

  const summary = stats
    ? `${L('bpm', 'Tempo (BPM)')}: ${fmtNum(stats.bpm, 1)} | ${L('taps', 'Taps')}: ${stats.count} | ${L('avgInterval', 'Avg interval')}: ${fmtNum(stats.mean, 0)} ms | ${L('stability', 'Consistency')}: ${L(stats.tier.key, stats.tier.fb)}`
    : ''

  return (
    <div className="space-y-5">
      {/* 大按钮 */}
      <button
        type="button"
        onClick={tap}
        className="w-full select-none rounded-2xl border-2 border-dashed py-12 text-center transition active:scale-[0.99]"
        style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-subtle))' }}
      >
        <span className="block text-2xl font-bold tracking-wide" style={{ color: 'rgb(var(--text))' }}>
          {L('tapPrompt', 'TAP')}
        </span>
        <span className="mt-1 block text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>
          {L('tapHint', 'Tap here, or press the T key')}
        </span>
      </button>

      {/* 读数 */}
      <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ResultCard
          label={L('bpm', 'Tempo (BPM)')}
          value={stats ? fmtNum(stats.bpm, 1) : L('waiting', 'Tap at least twice')}
          highlight
        />
        <ResultCard label={L('taps', 'Taps')} value={String(taps.length)} />
        <ResultCard label={L('avgInterval', 'Avg interval')} value={stats ? `${fmtNum(stats.mean, 0)} ms` : '—'} />
        <ResultCard
          label={L('stability', 'Consistency')}
          value={stats ? L(stats.tier.key, stats.tier.fb) : '—'}
          sublabel={stats ? `±${fmtNum(stats.cv * 100, 1)}%` : undefined}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CopyButton value={summary} disabled={!stats} />
        <button
          type="button"
          onClick={() => setTaps([])}
          disabled={taps.length === 0}
          className="rounded-lg border px-3 py-1.5 text-sm transition-colors disabled:opacity-40"
          style={selectStyle}
        >
          {L('reset', 'Reset')}
        </button>
        {stats && (
          <span className="ml-auto text-xs font-semibold" style={{ color: stats.tier.color }}>
            ● {L(stats.tier.key, stats.tier.fb)}
          </span>
        )}
      </div>

      <CalculatorNote>
        {L(
          'note',
          '🥁 Keep tapping through eight beats or so — the counter averages your last 8 intervals, so early wild taps fade out. If the reading is roughly double what you expect, the song is in half-time: tap the half note instead. A gap longer than 3 seconds restarts the count.',
        )}
      </CalculatorNote>
    </div>
  )
}
