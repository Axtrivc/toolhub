'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNum } from '@/lib/format'
import { simpleInterestCalculatorL10n } from '@/lib/i18n/tools-l10n/simple-interest-calculator'
import { fmtUSDValue } from './batchGenerators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'simple-interest-calculator': simpleInterestCalculatorL10n })

// ── 单利计算器 ──
export const SimpleInterestCalculatorClient = makeCalculatorClient({
  slug: 'simple-interest-calculator',
  l10n: simpleInterestCalculatorL10n,
  inputs: [
    { key: 'principal', label: 'Principal', suffix: '$', default: '10000', slider: { min: 100, max: 1000000, step: 100 } },
    { key: 'rate', label: 'Annual rate', suffix: '%', default: '5', slider: { min: 0, max: 20, step: 0.25 } },
    { key: 'years', label: 'Years', default: '3', slider: { min: 1, max: 30, step: 1 } },
  ],
  outputs: [
    { key: 'interest', label: 'Interest earned', highlight: true },
    { key: 'total', label: 'Total amount' },
  ],
  compute: (v, locale) => {
    const p = toNum(v.principal)
    const r = toNum(v.rate) / 100
    const t = toNum(v.years)
    if (p < 0 || r < 0 || t < 0) {
      return {
        interest: `⚠️ ${tui('simple-interest-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`,
        total: '—',
      }
    }
    const interest = p * r * t
    return {
      interest: fmtUSDValue(interest),
      total: fmtUSDValue(p + interest),
    }
  },
  chart: { kind: 'compare', title: 'Principal + interest' },
  compare: (v) => {
    const p = toNum(v.principal)
    const interest = p * (toNum(v.rate) / 100) * toNum(v.years)
    if (!(p >= 0) || !(interest >= 0)) return null
    return {
      rows: [
        { label: 'Total amount', segments: [
          { label: 'Principal', value: p, color: 'var(--chart-coral)' },
          { label: 'Interest', value: interest, color: 'var(--chart-teal)' },
        ] },
      ],
      formatTotal: (n) => fmtUSDValue(n),
    }
  },
  note: '💵 Simple interest: I = P × r × t. Unlike compound interest, you earn nothing on accumulated interest.',
})
