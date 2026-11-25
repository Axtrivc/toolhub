'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { ratioCalculatorL10n } from '@/lib/i18n/tools-l10n/ratio-calculator'
import { gcd } from './batch3Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'ratio-calculator': ratioCalculatorL10n })

export const RatioCalculatorClient = makeCalculatorClient({
  slug: 'ratio-calculator',
  l10n: ratioCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'a', label: 'A', default: '3', slider: { min: 1, max: 100, step: 1 } },
    { key: 'b', label: 'B', default: '4', slider: { min: 1, max: 100, step: 1 } },
    { key: 'c', label: 'C (or leave blank to solve)', default: '9', slider: { min: 1, max: 100, step: 1 } },
  ],
  outputs: [
    { key: 'ratio', label: 'A : B = C : D', highlight: true },
    { key: 'd', label: 'D = ' },
  ],
  compute: (v, locale) => {
    const a = toNum(v.a)
    const b = toNum(v.b)
    const c = toNum(v.c)
    if (a === 0 || b === 0) return { ratio: `⚠️ ${tui('ratio-calculator', locale, 'errAB', 'A and B cannot be 0')}`, d: '—' }
    // 解比例:A/B = C/D → D = B*C/A
    const d = (b * c) / a
    const g = gcd(a, b)
    return {
      ratio: `${fmtNum(a / g, 0)} : ${fmtNum(b / g, 0)} = ${fmtNum(c, 0)} : ${fmtNum(d, 2)}`,
      d: fmtNum(d, 2),
    }
  },
  chart: { kind: 'compare', title: 'A : B vs C : D' },
  compare: (v) => {
    const a = toNum(v.a), b = toNum(v.b), c = toNum(v.c)
    if (!(a > 0) || !(b > 0) || !(c >= 0)) return null
    const d = (b * c) / a
    return {
      rows: [
        { label: 'A : B', segments: [
          { label: 'A', value: a, color: 'var(--chart-coral)' },
          { label: 'B', value: b, color: 'var(--chart-pale)' },
        ] },
        { label: 'C : D', segments: [
          { label: 'C', value: c, color: 'var(--chart-teal)' },
          { label: 'D', value: d, color: 'var(--chart-pale)' },
        ] },
      ],
      formatTotal: (n) => fmtNum(n, 1),
    }
  },
  note: '⚖️ Solves proportions. Example: 3/4 = 9/D → D = 12. Useful for recipes, scaling, and maps.',
})
