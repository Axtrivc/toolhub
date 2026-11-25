'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { WaistToHeightRatioCalculatorL10n } from '@/lib/i18n/tools-l10n/waist-to-height-ratio-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'waist-to-height-ratio-calculator': WaistToHeightRatioCalculatorL10n })

// ───────────────────────────────────────────
// Waist to Height Ratio
// ───────────────────────────────────────────
export const WaistToHeightRatioCalculatorClient = makeCalculatorClient({
  slug: 'waist-to-height-ratio-calculator',
  l10n: WaistToHeightRatioCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'waist', label: 'Waist circumference', suffix: 'cm', default: '85', slider: { min: 50, max: 180, step: 1 } },
    { key: 'height', label: 'Height', suffix: 'cm', default: '175', slider: { min: 120, max: 220, step: 1 } },
  ],
  presets: [
    { label: 'Healthy ≈ 0.45', values: { waist: '77', height: '170' } },
    { label: 'Increased ≈ 0.55', values: { waist: '94', height: '170' } },
    { label: 'High ≈ 0.65', values: { waist: '110', height: '170' } },
  ],
  outputs: [
    { key: 'whtr', label: 'Waist-to-height ratio', highlight: true, sublabel: 'Waist ÷ height' },
    { key: 'category', label: 'Health risk category' },
    { key: 'healthyWaist', label: 'Waist at WHtR 0.5', sublabel: 'Half your height' },
    { key: 'toTrim', label: 'To reach healthy range' },
  ],
  compute: (v, locale) => {
    const waist = toNumStrict(v.waist)
    const height = toNumStrict(v.height)
    if (!(waist > 0) || !(height > 0)) {
      return {
        whtr: `⚠️ ${tui('waist-to-height-ratio-calculator', locale, 'errInvalid', 'Waist and height must be above zero')}`,
        category: '—', healthyWaist: '—', toTrim: '—',
      }
    }
    const whtr = waist / height
    const catKey = whtr < 0.4 ? 'cat.slim' : whtr < 0.5 ? 'cat.healthy' : whtr < 0.6 ? 'cat.increased' : 'cat.high'
    const catFb = catKey === 'cat.slim' ? 'Slim — monitor overall nutrition'
      : catKey === 'cat.healthy' ? 'Healthy — keep it up'
      : catKey === 'cat.increased' ? 'Increased risk — act now'
      : 'High risk — talk to a professional'
    const toTrim = whtr <= 0.5
      ? tui('waist-to-height-ratio-calculator', locale, 'already', 'Already in the healthy range')
      : `${fmtNum(Math.max(0, waist - 0.5 * height), 1)} cm`
    return {
      whtr: whtr.toFixed(2),
      category: tui('waist-to-height-ratio-calculator', locale, catKey, catFb),
      healthyWaist: `${fmtNum(height / 2, 1)} cm`,
      toTrim,
    }
  },
  chart: {
    kind: 'gauge',
    title: 'Your WHtR on the scale',
    valueKey: 'whtr',
    // 刻度取 [0,1]:GaugeChart 端点标注走 Math.round,0.3/0.8 会被印成
    // "0"和"1"且指针位置与印出来的刻度对不上;0-1 刻度下 0.5 恰在正中,
    // 呼应"腰围不超过身高一半"的主张,红色高风险区由尾段延伸补满到 1
    min: 0,
    max: 1,
    zones: [
      { upTo: 0.4, color: 'var(--chart-coral)', label: 'Slim' },
      { upTo: 0.5, color: 'var(--chart-teal)', label: 'Healthy' },
      { upTo: 0.6, color: 'var(--chart-amber)', label: 'Increased risk' },
      { upTo: 0.8, color: 'var(--chart-ink)', label: 'High risk' },
    ],
    formatValue: (n) => n.toFixed(2),
  },
  note: '📏 Measure halfway between the bottom of the ribs and the top of the hip bone, after a normal exhale. "Keep your waist under half your height" — the 0.5 rule — tracks cardiometabolic risk better than BMI alone and needs no age or sex adjustment.',
})
