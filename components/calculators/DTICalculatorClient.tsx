'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum } from '@/lib/format'
import { dtiCalculatorL10n } from '@/lib/i18n/tools-l10n/dti-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'dti-calculator': dtiCalculatorL10n })

export const DTICalculatorClient = makeCalculatorClient({
  slug: 'dti-calculator',
  l10n: dtiCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'income', label: 'Monthly gross income', suffix: '$', default: '6000', slider: { min: 500, max: 20000, step: 100 } },
    { key: 'debts', label: 'Monthly debt payments', suffix: '$', default: '1500', slider: { min: 0, max: 10000, step: 50 } },
  ],
  outputs: [
    { key: 'dti', label: 'Debt-to-income ratio', highlight: true },
    { key: 'max', label: 'Max mortgage (28/36 rule)', sublabel: 'min(front-end 28%, back-end 36% minus debts)' },
    { key: 'front28', label: 'Front-end max (28% rule)', sublabel: '28% of gross monthly income' },
    { key: 'back36', label: 'Back-end max (36% less debt)', sublabel: 'max(0, 36% of income − monthly debts)' },
    { key: 'verdict', label: 'Lender assessment' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('dti-calculator', locale, key, fb)
    const inc = toNum(v.income)
    const debts = toNum(v.debts)
    // 收入为 0/空时无法计算比率,不能给「健康」结论
    if (inc <= 0) {
      return { dti: '—', max: '—', front28: '—', back36: '—', verdict: `⚠️ ${T('errIncome', 'Enter your monthly income')}` }
    }
    // 负债务会显示「−25% ✓ Healthy」的荒谬结论
    if (debts < 0) {
      return { dti: '—', max: '—', front28: '—', back36: '—', verdict: `⚠️ ${T('errNonNegative', 'Values cannot be negative')}` }
    }
    const dti = (debts / inc) * 100
    const front28 = inc * 0.28
    const back36 = Math.max(0, inc * 0.36 - debts)
    const max28 = Math.min(front28, back36)
    let verdict: string
    if (dti < 36) verdict = T('verdictHealthy', '✓ Healthy — most lenders approve')
    // 43% 是多数贷款方的上限,恰为 43% 仍属「已达上限」而非「被拒」
    else if (dti <= 43) verdict = T('verdictTight', '⚠️ Tight — maximum most lenders allow')
    else verdict = T('verdictHigh', '✗ High — likely to be denied')
    return {
      dti: `${fmtNum(dti, 1)}%`,
      max: fmtUSD(max28),
      front28: fmtUSD(front28),
      back36: fmtUSD(back36),
      verdict,
    }
  },
  chart: {
    kind: 'gauge',
    title: 'Debt-to-income health',
    valueKey: 'dti',
    min: 0,
    max: 60,
    zones: [
      { upTo: 36, color: 'var(--chart-teal)', label: 'Healthy' },
      { upTo: 43, color: 'var(--chart-amber)', label: 'Tight' },
      { upTo: 50, color: 'var(--chart-coral)', label: 'High' },
      { upTo: 60, color: 'var(--chart-ink)', label: 'Likely denied' },
    ],
    formatValue: (n) => `${n.toFixed(1)}%`,
  },
  note: '🏦 Front-end 28% rule = 0.28 × income (housing only). Back-end 36% rule = max(0, 0.36 × income − monthly debts). Max mortgage (28/36 rule) = min(0.28 × income, back-end max). Existing DTI below 36% is healthy; 43% is typically the back-end ceiling many lenders allow.',
})
