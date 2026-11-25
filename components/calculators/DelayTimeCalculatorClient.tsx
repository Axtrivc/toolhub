'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { DelayTimeCalculatorL10n } from '@/lib/i18n/tools-l10n/delay-time-calculator'

// ── 延迟时间:BPM → 各音符毫秒与 LFO ──

function bpmOrNaN(s: string): number {
  const bpm = toNumStrict(s)
  return isFinite(bpm) && bpm >= 20 && bpm <= 300 ? bpm : NaN
}

export const DelayTimeCalculatorClient = makeCalculatorClient({
  slug: 'delay-time-calculator',
  l10n: DelayTimeCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'bpm', label: 'Tempo', suffix: 'BPM', default: '120', slider: { min: 40, max: 220, step: 1 } },
  ],
  outputs: [
    { key: 'quarter', label: 'Quarter (1/4)', highlight: true },
    { key: 'half', label: 'Half (1/2)' },
    { key: 'whole', label: 'Whole (1/1)' },
    { key: 'eighth', label: 'Eighth (1/8)' },
    { key: 'eighthD', label: 'Dotted eighth (1/8.)' },
    { key: 'eighthT', label: 'Triplet eighth (1/8T)' },
    { key: 'sixteenth', label: 'Sixteenth (1/16)' },
    { key: 'sixteenthD', label: 'Dotted sixteenth (1/16.)' },
    { key: 'sixteenthT', label: 'Triplet sixteenth (1/16T)' },
    { key: 'thirtysecond', label: 'Thirty-second (1/32)' },
    { key: 'lfoQuarter', label: 'LFO rate · 1/4' },
    { key: 'lfoEighth', label: 'LFO rate · 1/8' },
    { key: 'lfoSixteenth', label: 'LFO rate · 1/16' },
  ],
  sample: { bpm: '120' },
  presets: [
    { label: '120 — studio default', values: { bpm: '120' } },
    { label: '90 — hip-hop', values: { bpm: '90' } },
    { label: '140 — EDM', values: { bpm: '140' } },
    { label: '60 — ambient / half-time', values: { bpm: '60' } },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(DelayTimeCalculatorL10n, locale, k, fb)
    const err = (msg: string) => ({
      quarter: `⚠️ ${msg}`, half: '—', whole: '—', eighth: '—', eighthD: '—', eighthT: '—',
      sixteenth: '—', sixteenthD: '—', sixteenthT: '—', thirtysecond: '—',
      lfoQuarter: '—', lfoEighth: '—', lfoSixteenth: '—',
    })
    const bpm = bpmOrNaN(v.bpm)
    if (isNaN(bpm)) return err(L('errBpm', 'Enter a tempo between 20 and 300 BPM'))
    const q = 60000 / bpm
    const ms = (x: number) => `${fmtNum(x, 1)} ms`
    const hz = (perBeat: number) => `${fmtNum((bpm / 60) * perBeat, 2)} Hz`
    return {
      whole: ms(q * 4),
      half: ms(q * 2),
      quarter: ms(q),
      eighth: ms(q / 2),
      eighthD: ms(q * 0.75),
      eighthT: ms((q * 2) / 3),
      sixteenth: ms(q / 4),
      sixteenthD: ms(q * 0.375),
      sixteenthT: ms(q / 3),
      thirtysecond: ms(q / 8),
      lfoQuarter: hz(1),
      lfoEighth: hz(2),
      lfoSixteenth: hz(4),
    }
  },
  chart: { kind: 'compare', title: 'Note lengths at this tempo' },
  compare: (v) => {
    const bpm = bpmOrNaN(v.bpm)
    if (isNaN(bpm)) return null
    const q = 60000 / bpm
    const colors = ['var(--chart-coral)', 'var(--chart-teal)', 'var(--chart-amber)', 'var(--chart-ink)', 'var(--chart-muted)']
    const rows = [q * 4, q * 2, q, q / 2, q / 4].map((msv, i) => ({
      label: ['1/1', '1/2', '1/4', '1/8', '1/16'][i],
      segments: [{ label: 'Delay time', value: msv, color: colors[i] }],
    }))
    return { rows, formatTotal: (n) => `${fmtNum(n, 1)} ms` }
  },
  note: '🎸 Dotted = ×1.5, triplet = ×2/3. Analog delay pedals have no note switch — dial milliseconds directly: 375 ms is the dotted eighth at 120 BPM. On digital units 2-3 feedback repeats sound most tape-like, and 10-30 ms of pre-delay keeps the dry signal out of the reverb wash.',
})
