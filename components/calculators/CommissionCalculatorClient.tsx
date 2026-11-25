'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { commissionCalculatorL10n } from '@/lib/i18n/tools-l10n/commission-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'commission-calculator': commissionCalculatorL10n })

export const CommissionCalculatorClient = makeCalculatorClient({
  slug: 'commission-calculator',
  l10n: commissionCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'sales', label: 'Total sales', suffix: '$', default: '50000', slider: { min: 0, max: 500000, step: 5000 } },
    { key: 'rate', label: 'Commission rate', suffix: '%', default: '5', slider: { min: 0, max: 20, step: 0.5 } },
    { key: 'base', label: 'Base salary', suffix: '$', default: '3000', slider: { min: 0, max: 20000, step: 250 } },
  ],
  outputs: [
    { key: 'commission', label: 'Commission earned' },
    { key: 'total', label: 'Total earnings', highlight: true },
  ],
  compute: (v, locale) => {
    const sales = toNum(v.sales)
    const rate = toNum(v.rate) / 100
    const base = toNum(v.base)
    if (sales < 0 || rate < 0 || base < 0) {
      return { commission: `⚠️ ${tui('commission-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`, total: '—' }
    }
    const commission = sales * rate
    return {
      commission: fmtUSD(commission),
      total: fmtUSD(base + commission),
    }
  },
  chart: { kind: 'compare', title: 'Total earnings mix' },
  compare: (v) => {
    const base = toNum(v.base), comm = toNum(v.sales) * (toNum(v.rate) / 100)
    if (!(base >= 0) || !(comm >= 0)) return null
    return {
      rows: [
        { label: 'Total pay', segments: [
          { label: 'Base salary', value: base, color: 'var(--chart-coral)' },
          { label: 'Commission', value: comm, color: 'var(--chart-teal)' },
        ] },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  note: '💼 Common for sales reps and real estate agents. Real estate agents typically earn 2.5-3% per side.',
})
