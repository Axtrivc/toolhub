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
    { key: 'max', label: 'Max mortgage payment (28% rule)' },
    { key: 'verdict', label: 'Lender assessment' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('dti-calculator', locale, key, fb)
    const inc = toNum(v.income)
    const debts = toNum(v.debts)
    // 收入为 0/空时无法计算比率,不能给「健康」结论
    if (inc <= 0) {
      return { dti: '—', max: '—', verdict: `⚠️ ${T('errIncome', 'Enter your monthly income')}` }
    }
    // 负债务会显示「−25% ✓ Healthy」的荒谬结论
    if (debts < 0) {
      return { dti: '—', max: '—', verdict: `⚠️ ${T('errNonNegative', 'Values cannot be negative')}` }
    }
    const dti = (debts / inc) * 100
    // 28% 前端法则还要被 36% 后端约束:最大月供不能让总 DTI(含既有债务)超 36%,且不为负
    const max28 = Math.max(0, Math.min(inc * 0.28, inc * 0.36 - debts))
    let verdict: string
    if (dti < 36) verdict = T('verdictHealthy', '✓ Healthy — most lenders approve')
    // 43% 是多数贷款方的上限,恰为 43% 仍属「已达上限」而非「被拒」
    else if (dti <= 43) verdict = T('verdictTight', '⚠️ Tight — maximum most lenders allow')
    else verdict = T('verdictHigh', '✗ High — likely to be denied')
    return {
      dti: `${fmtNum(dti, 1)}%`,
      max: fmtUSD(max28),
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
  note: '🏦 DTI is what lenders use to evaluate loan eligibility. Below 36% is healthy, 43% is typically the max for mortgages.',
})
