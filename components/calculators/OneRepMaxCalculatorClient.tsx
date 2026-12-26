'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { OneRepMaxCalculatorL10n } from '@/lib/i18n/tools-l10n/one-rep-max-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'one-rep-max-calculator': OneRepMaxCalculatorL10n })

// ───────────────────────────────────────────
// One Rep Max Calculator(Epley / Brzycki / Lander)
// ───────────────────────────────────────────
export const OneRepMaxCalculatorClient = makeCalculatorClient({
  slug: 'one-rep-max-calculator',
  l10n: OneRepMaxCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'weight', label: 'Weight lifted', default: '100', slider: { min: 1, max: 400, step: 2.5 } },
    { key: 'reps', label: 'Reps completed', default: '5', slider: { min: 1, max: 12, step: 1 } },
    { key: 'unit', label: 'Unit', default: 'kg', options: [
      { label: 'Kilograms (kg)', value: 'kg' },
      { label: 'Pounds (lb)', value: 'lb' },
    ]},
  ],
  outputs: [
    { key: 'epley', label: 'Epley 1RM', highlight: true, sublabel: 'w × (1 + reps/30)' },
    { key: 'brzycki', label: 'Brzycki 1RM' },
    { key: 'lander', label: 'Lander 1RM', sublabel: 'w / (1.013 − 0.0267123 × reps)' },
    { key: 'avg', label: 'Average of three' },
    { key: 'w90', label: '90% of 1RM', sublabel: 'Heavy singles & doubles' },
    { key: 'w80', label: '80% of 1RM', sublabel: 'Strength: 3-5 reps' },
    { key: 'w70', label: '70% of 1RM', sublabel: 'Hypertrophy: 8-12 reps' },
    { key: 'w60', label: '60% of 1RM', sublabel: 'Speed work & warm-ups' },
  ],
  compute: (v, locale) => {
    const w = toNumStrict(v.weight)
    const reps = toNum(v.reps)
    const unit = v.unit === 'lb' ? 'lb' : 'kg'
    if (!(w > 0) || !Number.isInteger(reps) || reps < 1 || reps > 12) {
      return {
        epley: `⚠️ ${tui('one-rep-max-calculator', locale, 'errInvalid', 'Enter a positive weight and 1-12 reps')}`,
        brzycki: '—', lander: '—', avg: '—', w90: '—', w80: '—', w70: '—', w60: '—',
      }
    }
    const epley = w * (1 + reps / 30)
    const brzycki = (w * 36) / (37 - reps)
    const lander = w / (1.013 - 0.0267123 * reps)
    const avg = (epley + brzycki + lander) / 3
    const pct = (p: number) => `${fmtNum(avg * p, 1)} ${unit}`
    return {
      epley: `${fmtNum(epley, 1)} ${unit}`,
      brzycki: `${fmtNum(brzycki, 1)} ${unit}`,
      lander: `${fmtNum(lander, 1)} ${unit}`,
      avg: `${fmtNum(avg, 1)} ${unit}`,
      w90: pct(0.9),
      w80: pct(0.8),
      w70: pct(0.7),
      w60: pct(0.6),
    }
  },
  chart: { kind: 'series', title: 'Training weight ladder' },
  series: (v) => {
    const w = toNumStrict(v.weight)
    const reps = toNum(v.reps)
    if (!(w > 0) || !Number.isInteger(reps) || reps < 1 || reps > 12) return null
    const epley = w * (1 + reps / 30)
    const brzycki = (w * 36) / (37 - reps)
    const lander = w / (1.013 - 0.0267123 * reps)
    const avg = (epley + brzycki + lander) / 3
    const pcts = [95, 90, 85, 80, 75, 70, 65, 60, 55, 50]
    const unit = v.unit === 'lb' ? 'lb' : 'kg'
    return {
      xLabels: pcts.map((p) => `${p}%`),
      lines: [{ key: 'weight', label: 'Working weight', color: 'var(--chart-coral)', points: pcts.map((p) => avg * (p / 100)), area: true }],
      // y 轴带单位(与 weight-loss 的 kg、steps 的 mi 同口径),随 kg/lb 切换
      formatY: (n) => `${n.toFixed(1)} ${unit}`,
    }
  },
  presets: [
    { label: 'Bench 5×5 top set', values: { weight: '80', reps: '5', unit: 'kg' } },
    { label: 'Squat heavy triple', values: { weight: '140', reps: '3', unit: 'kg' } },
    { label: 'Deadlift 8 reps', values: { weight: '160', reps: '8', unit: 'kg' } },
  ],
  note: '🏋️ Formulas assume a hard set stopped 1-2 reps shy of failure. Past ~10 reps Epley drifts high — take the lowest estimate for conservative programming, and only test a true 1RM with a spotter.',
})
