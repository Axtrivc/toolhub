'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { cashBackCalculatorL10n } from '@/lib/i18n/tools-l10n/cash-back-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'cash-back-calculator': cashBackCalculatorL10n })

export const CashBackCalculatorClient = makeCalculatorClient({
  slug: 'cash-back-calculator',
  l10n: cashBackCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'spend', label: 'Monthly spending', suffix: '$', default: '2000', slider: { min: 0, max: 10000, step: 100 } },
    { key: 'rate', label: 'Cash back rate', suffix: '%', default: '2', slider: { min: 0, max: 10, step: 0.25 } },
    { key: 'fee', label: 'Annual card fee', suffix: '$', default: '0', slider: { min: 0, max: 1000, step: 25 } },
  ],
  outputs: [
    { key: 'monthly', label: 'Monthly cash back' },
    { key: 'annual', label: 'Annual cash back (before fee)', highlight: true },
    { key: 'net', label: 'Net value (after fee)' },
  ],
  compute: (v, locale) => {
    const spend = toNum(v.spend)
    const rate = toNum(v.rate) / 100
    const fee = toNum(v.fee)
    if (spend < 0 || rate < 0 || fee < 0) {
      return { monthly: `⚠️ ${tui('cash-back-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`, annual: '—', net: '—' }
    }
    const monthly = spend * rate
    const annual = monthly * 12
    return {
      monthly: fmtUSD(monthly),
      annual: fmtUSD(annual),
      net: fmtUSD(annual - fee),
    }
  },
  chart: { kind: 'compare', title: 'Rewards vs annual fee' },
  compare: (v) => {
    const annual = toNum(v.spend) * (toNum(v.rate) / 100) * 12
    const fee = toNum(v.fee)
    if (!(annual >= 0) || !(fee >= 0)) return null
    return {
      rows: [
        { label: 'Cash back / year', segments: [{ label: 'Rewards', value: annual, color: 'var(--chart-teal)' }] },
        { label: 'Annual fee', segments: [{ label: 'Fee', value: fee, color: 'var(--chart-ink)' }] },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  note: '💳 Compare rewards cards honestly. A $95 fee is worth it only if you earn more than $95 extra in rewards.',
})
