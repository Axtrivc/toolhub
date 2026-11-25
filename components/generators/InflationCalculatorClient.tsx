'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { inflationCalculatorL10n } from '@/lib/i18n/tools-l10n/inflation-calculator'
import { fmtUSDValue } from './batchGenerators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'inflation-calculator': inflationCalculatorL10n })

// ── 通货膨胀计算器 ──
export const InflationCalculatorClient = makeCalculatorClient({
  slug: 'inflation-calculator',
  l10n: inflationCalculatorL10n,
  inputs: [
    { key: 'amount', label: 'Amount', suffix: '$', default: '1000', slider: { min: 10, max: 100000, step: 10 } },
    { key: 'rate', label: 'Annual inflation', suffix: '%', default: '3', slider: { min: 0, max: 15, step: 0.25 } },
    { key: 'years', label: 'Years', default: '10', slider: { min: 1, max: 40, step: 1 } },
  ],
  outputs: [
    { key: 'future', label: 'Equivalent cost in future', highlight: true },
    { key: 'lost', label: 'Purchasing power lost' },
  ],
  compute: (v, locale) => {
    const amount = toNum(v.amount)
    const rate = toNum(v.rate) / 100
    const years = toNum(v.years)
    if (amount < 0 || rate < 0 || years < 0) {
      return {
        future: `⚠️ ${tui('inflation-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`,
        lost: '—',
      }
    }
    const future = amount * Math.pow(1 + rate, years)
    return {
      future: fmtUSDValue(future),
      // future 为 0/Infinity 时除式变 NaN/±Inf,兜回 '—' 避免 "—%" 怪串
      lost: future > 0 && isFinite(future) ? `${fmtNum(((future - amount) / future) * 100, 1)}%` : '—',
    }
  },
  chart: { kind: 'series', title: 'Cost of the same basket' },
  series: (v) => {
    const amount = toNum(v.amount), rate = toNum(v.rate) / 100, years = Math.round(toNum(v.years))
    if (!(amount > 0) || !(rate >= 0) || !(years > 0) || years > 50) return null
    const xLabels: string[] = []
    const cost: number[] = []
    const today: number[] = []
    for (let y = 0; y <= years; y++) {
      xLabels.push(`Y${y}`)
      cost.push(amount * Math.pow(1 + rate, y))
      today.push(amount)
    }
    return {
      xLabels,
      lines: [
        { key: 'today', label: 'Costs today', color: 'var(--chart-muted)', points: today, dashed: true },
        { key: 'future', label: 'Costs then', color: 'var(--chart-ink)', points: cost, area: true },
      ],
      highlightBetween: { a: 'today', b: 'future', label: 'Inflation' },
      formatY: (n) => fmtUSDValue(n),
    }
  },
  note: '💸 $1000 today at 3% inflation is worth less each year. In 10 years you\'d need $1,344 to buy what $1,000 buys now.',
})
