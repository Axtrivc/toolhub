'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { billSplitCalculatorL10n } from '@/lib/i18n/tools-l10n/bill-split-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'bill-split-calculator': billSplitCalculatorL10n })

export const BillSplitCalculatorClient = makeCalculatorClient({
  slug: 'bill-split-calculator',
  l10n: billSplitCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'total', label: 'Bill total', suffix: '$', default: '120', slider: { min: 0, max: 1000, step: 5 } },
    { key: 'tip', label: 'Tip', suffix: '%', default: '18', slider: { min: 0, max: 30, step: 1 } },
    { key: 'people', label: 'Number of people', default: '4', slider: { min: 1, max: 30, step: 1 } },
  ],
  outputs: [
    { key: 'perPerson', label: 'Each person pays', highlight: true },
    { key: 'tipAmount', label: 'Total tip' },
    { key: 'grandTotal', label: 'Grand total' },
  ],
  compute: (v, locale) => {
    const total = toNum(v.total)
    const tipPct = toNum(v.tip) / 100
    const people = Math.round(toNum(v.people))
    // 负账单/负小费会输出负人均/负总额的看似合理结果,与同文件 commission/cash-back 一致拦截
    if (total < 0 || tipPct < 0) {
      const neg = `⚠️ ${tui('bill-split-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`
      return { perPerson: neg, tipAmount: '—', grandTotal: '—' }
    }
    const tipAmount = total * tipPct
    const grand = total + tipAmount
    return {
      perPerson: people >= 1 ? fmtUSD(grand / people) : `⚠️ ${tui('bill-split-calculator', locale, 'errMinOnePerson', 'Enter at least 1 person')}`,
      tipAmount: fmtUSD(tipAmount),
      grandTotal: fmtUSD(grand),
    }
  },
  chart: { kind: 'compare', title: 'Bill + tip' },
  compare: (v) => {
    const total = toNum(v.total), tip = total * (toNum(v.tip) / 100)
    if (!(total >= 0) || !(tip >= 0)) return null
    return {
      rows: [
        { label: 'Grand total', segments: [
          { label: 'Bill', value: total, color: 'var(--chart-coral)' },
          { label: 'Tip', value: tip, color: 'var(--chart-teal)' },
        ] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '🍽️ Splits a bill evenly including tip. For itemized splitting, calculate per-person items separately.',
})
