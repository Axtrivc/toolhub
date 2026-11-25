'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { Vo2MaxCalculatorL10n } from '@/lib/i18n/tools-l10n/vo2-max-calculator'
import { fmtClock } from './batch26Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'vo2-max-calculator': Vo2MaxCalculatorL10n })

// ───────────────────────────────────────────
// VO2 Max(Cooper 12 分钟跑 + 静息心率法)
// ───────────────────────────────────────────
function vo2RatingKey(vo2: number): string {
  if (vo2 >= 60) return 'rate.exc'
  if (vo2 >= 52) return 'rate.vgood'
  if (vo2 >= 44) return 'rate.good'
  if (vo2 >= 36) return 'rate.fair'
  if (vo2 >= 28) return 'rate.poor'
  return 'rate.vpoor'
}

export const Vo2MaxCalculatorClient = makeCalculatorClient({
  slug: 'vo2-max-calculator',
  l10n: Vo2MaxCalculatorL10n,
  urlState: true,
  inputs: [
    // 滑杆范围对齐仪表盘 [15,70]:1200 m → VO₂ 15.5、3600 m → 69.2,
    // 拖到任意位置都不会撞上仪表 clamp(旧 max 5000 会算出 VO₂ 100 的
    // 不可能值,卡片与仪表大字互相矛盾);手输仍按 compute 的 400-8000 校验
    { key: 'distance', label: '12-minute run distance', suffix: 'm', default: '2400', slider: { min: 1200, max: 3600, step: 25 } },
    { key: 'hrmax', label: 'Max heart rate', suffix: 'bpm', default: '190', slider: { min: 140, max: 220, step: 1 } },
    { key: 'hrrest', label: 'Resting heart rate', suffix: 'bpm', default: '60', slider: { min: 40, max: 100, step: 1 } },
  ],
  outputs: [
    { key: 'vo2Cooper', label: 'VO₂ max (Cooper test)', highlight: true, sublabel: 'From 12-min distance' },
    { key: 'vo2Rest', label: 'VO₂ max (heart-rate method)', sublabel: '15.3 × HRmax ÷ HRrest' },
    { key: 'rating', label: 'Fitness rating', sublabel: 'Adult bands; vary by age & sex' },
    { key: 'pace12', label: '12-min run pace', sublabel: 'min/km' },
  ],
  compute: (v, locale) => {
    const d = toNumStrict(v.distance)
    const hrmax = toNum(v.hrmax)
    const hrrest = toNum(v.hrrest)
    if (!(d >= 400) || d > 8000 || hrmax < 100 || hrmax > 230 || hrrest < 30 || hrrest > 120) {
      return {
        vo2Cooper: `⚠️ ${tui('vo2-max-calculator', locale, 'errInvalid', 'Enter a run distance of 400-8,000 m, max HR 100-230, resting HR 30-120')}`,
        vo2Rest: '—', rating: '—', pace12: '—',
      }
    }
    const vo2Cooper = (d - 504.9) / 44.73
    const vo2Rest = (15.3 * hrmax) / hrrest
    const ratingKey = vo2RatingKey(vo2Cooper)
    const rating = tui('vo2-max-calculator', locale, ratingKey,
      ratingKey === 'rate.exc' ? 'Excellent' : ratingKey === 'rate.vgood' ? 'Very good' : ratingKey === 'rate.good' ? 'Good'
      : ratingKey === 'rate.fair' ? 'Fair' : ratingKey === 'rate.poor' ? 'Poor' : 'Very poor')
    return {
      vo2Cooper: `${fmtNum(vo2Cooper, 1)} ml/kg/min`,
      vo2Rest: `${fmtNum(vo2Rest, 1)} ml/kg/min`,
      rating,
      pace12: `${fmtClock(12 / (d / 1000))} /km`,
    }
  },
  chart: {
    kind: 'gauge',
    title: 'Your VO₂ max rating',
    valueKey: 'vo2Cooper',
    min: 15,
    max: 70,
    zones: [
      { upTo: 28, color: 'var(--chart-ink)', label: 'Very poor' },
      { upTo: 36, color: 'var(--chart-coral)', label: 'Poor' },
      { upTo: 44, color: 'var(--chart-amber)', label: 'Fair' },
      { upTo: 52, color: 'var(--chart-teal)', label: 'Good' },
      { upTo: 60, color: 'var(--chart-coral)', label: 'Very good' },
      { upTo: 70, color: 'var(--chart-rust)', label: 'Excellent' },
    ],
    formatValue: (n) => n.toFixed(1),
  },
  presets: [
    { label: 'Solid runner', values: { distance: '2800', hrmax: '190', hrrest: '55' } },
    { label: 'Recreational', values: { distance: '2200', hrmax: '185', hrrest: '65' } },
    { label: 'Competitive', values: { distance: '3400', hrmax: '195', hrrest: '50' } },
  ],
  note: '🏃 Cooper: VO₂max = (distance − 504.9) ÷ 44.73 (meters). Heart-rate method (Uth-Sørensen): 15.3 × HRmax ÷ HRrest — quick but rough. Lab values and field estimates routinely differ by 3-5 ml/kg/min.',
})
