'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { StepsToMilesCalculatorL10n } from '@/lib/i18n/tools-l10n/steps-to-miles-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'steps-to-miles-calculator': StepsToMilesCalculatorL10n })

// ───────────────────────────────────────────
// Steps to Miles(纯距离换算)
// ───────────────────────────────────────────
export const StepsToMilesCalculatorClient = makeCalculatorClient({
  slug: 'steps-to-miles-calculator',
  l10n: StepsToMilesCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'steps', label: 'Steps', default: '10000', slider: { min: 0, max: 30000, step: 100 } },
    { key: 'mode', label: 'Stride length', default: 'auto', options: [
      { label: 'From height', value: 'auto' },
      { label: 'Measured', value: 'manual' },
    ]},
    { key: 'height', label: 'Height', suffix: 'cm', default: '175', slider: { min: 120, max: 220, step: 1 } },
    { key: 'stride', label: 'Your stride length', suffix: 'cm', default: '72', slider: { min: 40, max: 120, step: 1 } },
    { key: 'pace', label: 'Walking pace', default: 'moderate', options: [
      { label: 'Slow', value: 'slow' },
      { label: 'Moderate', value: 'moderate' },
      { label: 'Brisk', value: 'brisk' },
    ]},
  ],
  outputs: [
    { key: 'miles', label: 'Distance', highlight: true, sublabel: 'miles' },
    { key: 'km', label: 'Distance (km)' },
    { key: 'perMile', label: 'Steps per mile' },
    { key: 'duration', label: 'Walking time', sublabel: 'At chosen pace' },
  ],
  compute: (v, locale) => {
    const steps = toNum(v.steps)
    const height = toNum(v.height)
    const stride = toNum(v.stride)
    const manual = v.mode === 'manual'
    const strideCm = manual ? stride : height * 0.414
    const invalid = steps < 0 || strideCm <= 0 || strideCm > 300 || (!manual && (height < 100 || height > 250))
    if (invalid) {
      return {
        miles: `⚠️ ${tui('steps-to-miles-calculator', locale, 'errInvalid', 'Enter positive values (height 100-250 cm in auto mode)')}`,
        km: '—', perMile: '—', duration: '—',
      }
    }
    const km = (steps * strideCm) / 100000
    const speedKmh = v.pace === 'slow' ? 3 : v.pace === 'brisk' ? 6.5 : 5
    const minutes = (km / speedKmh) * 60
    // 先对总分钟取整再拆时/分:Math.floor(h) 与 Math.round(m%60) 各自取值时,
    // 59.5+ 分钟会舍入成 60 却不向小时进位,出现 "1 h 60 min" 这类非法组合
    const durMin = Math.round(minutes)
    return {
      miles: `${fmtNum(km / 1.609344, 2)} mi`,
      km: `${fmtNum(km, 2)} km`,
      perMile: `${fmtNum(1609.344 / (strideCm / 100), 0)}`,
      duration: durMin >= 60
        ? `${Math.floor(durMin / 60)} h ${durMin % 60} min`
        : `${durMin} min`,
    }
  },
  chart: { kind: 'series', title: 'More steps, more distance' },
  series: (v) => {
    const height = toNum(v.height)
    const stride = toNum(v.stride)
    const manual = v.mode === 'manual'
    const strideCm = manual ? stride : height * 0.414
    if (strideCm <= 0 || strideCm > 300 || (!manual && (height < 100 || height > 250))) return null
    const marks = [2000, 4000, 6000, 8000, 10000, 12000]
    return {
      xLabels: marks.map((n) => (n / 1000).toLocaleString('en-US') + 'k'),
      lines: [{
        key: 'miles', label: 'Miles', color: 'var(--chart-coral)',
        points: marks.map((n) => (n * strideCm) / 100000 / 1.609344),
        area: true,
      }],
      formatY: (n) => `${n.toFixed(1)} mi`,
    }
  },
  presets: [
    { label: '10k steps day', values: { steps: '10000', mode: 'auto', height: '175', pace: 'moderate' } },
    { label: 'Sedentary day', values: { steps: '3000', mode: 'auto', height: '175', pace: 'slow' } },
    { label: 'Active 15k', values: { steps: '15000', mode: 'auto', height: '175', pace: 'brisk' } },
  ],
  note: '👟 Walking stride ≈ height × 0.414 (shorter than your running stride). For a true number, walk 10 normal-pace steps and divide the distance by 10. Pace bands: slow ≈3 km/h, moderate ≈5, brisk ≈6.5. Wrist trackers credit every arm swing — compare trends on the same device.',
})
