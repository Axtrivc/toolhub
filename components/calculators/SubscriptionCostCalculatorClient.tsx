'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum } from '@/lib/format'
import { SubscriptionCostCalculatorL10n } from '@/lib/i18n/tools-l10n/subscription-cost-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'subscription-cost-calculator': SubscriptionCostCalculatorL10n })

// ── 订阅支出计算器 ──
export const SubscriptionCostCalculatorClient = makeCalculatorClient({
  slug: 'subscription-cost-calculator',
  l10n: SubscriptionCostCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'monthlySubs', label: 'Monthly subscriptions total', suffix: '$', default: '45', slider: { min: 0, max: 500, step: 5 } },
    { key: 'yearlySubs', label: 'Yearly subscriptions total', suffix: '$', default: '120', slider: { min: 0, max: 2000, step: 10 } },
    { key: 'quarterlySubs', label: 'Quarterly subscriptions total', suffix: '$', default: '0', slider: { min: 0, max: 600, step: 5 } },
  ],
  outputs: [
    { key: 'monthly', label: 'True monthly cost', highlight: true },
    { key: 'yearly', label: 'Yearly total' },
    { key: 'fiveYear', label: 'Over 5 years' },
    { key: 'workHours', label: 'Work-hours per year', sublabel: 'At $25/h after tax' },
  ],
  compute: (v, locale) => {
    const monthly = toNum(v.monthlySubs)
    const yearly = toNum(v.yearlySubs)
    const quarterly = toNum(v.quarterlySubs)
    if (monthly < 0 || yearly < 0 || quarterly < 0) {
      return { monthly: `⚠️ ${tui('subscription-cost-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`, yearly: '—', fiveYear: '—', workHours: '—' }
    }
    const perMonth = monthly + yearly / 12 + quarterly / 3
    const perYear = perMonth * 12
    return {
      monthly: fmtUSD(perMonth),
      yearly: fmtUSD(perYear),
      fiveYear: fmtUSD(perYear * 5),
      workHours: `${fmtNum(perYear / 25, 0)} h`,
    }
  },
  chart: { kind: 'series', title: 'Total paid over time' },
  series: (v) => {
    const perMonth = toNum(v.monthlySubs) + toNum(v.yearlySubs) / 12 + toNum(v.quarterlySubs) / 3
    if (!(perMonth >= 0)) return null
    const marks = [0, 12, 24, 36, 48, 60]
    return {
      xLabels: ['Now', 'Y1', 'Y2', 'Y3', 'Y4', 'Y5'],
      lines: [{ key: 'total', label: 'Total paid', color: 'var(--chart-coral)', points: marks.map((m) => perMonth * m), area: true }],
      formatY: (n) => fmtUSD(n),
    }
  },
  note: '💡 List every recurring charge: streaming, cloud storage, apps, gym, domains, news. The 5-year column is the honest price of "it is only $9.99 a month".',
})
