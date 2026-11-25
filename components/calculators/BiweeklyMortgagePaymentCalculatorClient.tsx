'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum, toNumStrict } from '@/lib/format'
import { BiweeklyMortgagePaymentCalculatorL10n } from '@/lib/i18n/tools-l10n/biweekly-mortgage-payment-calculator'
import { amortPayment } from './batch21Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'biweekly-mortgage-payment-calculator': BiweeklyMortgagePaymentCalculatorL10n })

// ───────────────────────────────────────────
// Biweekly Payment Calculator(双周供加速)
// ───────────────────────────────────────────
export const BiweeklyMortgagePaymentCalculatorClient = makeCalculatorClient({
  slug: 'biweekly-mortgage-payment-calculator',
  l10n: BiweeklyMortgagePaymentCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'amount', label: 'Loan amount', suffix: '$', default: '320000', slider: { min: 50000, max: 1500000, step: 5000 } },
    { key: 'rate', label: 'Interest rate', suffix: '%', default: '6.5', slider: { min: 2, max: 12, step: 0.1 } },
    { key: 'years', label: 'Loan term', default: '30', options: [
      { label: '15 years', value: '15' },
      { label: '20 years', value: '20' },
      { label: '30 years', value: '30' },
    ]},
  ],
  outputs: [
    { key: 'interestSaved', label: 'Interest saved', highlight: true },
    { key: 'biweeklyPayment', label: 'Biweekly payment' },
    { key: 'monthlyPayment', label: 'Standard monthly payment' },
    { key: 'payoffTime', label: 'Payoff time' },
    { key: 'totalInterestMonthly', label: 'Total interest (monthly plan)' },
    { key: 'totalInterestBiweekly', label: 'Total interest (biweekly plan)' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('biweekly-mortgage-payment-calculator', locale, key, fb)
    const amount = toNumStrict(v.amount)
    const rate = toNum(v.rate)
    const years = Math.round(toNum(v.years))
    if (!(amount > 0) || !(rate >= 0) || !(years > 0)) {
      return {
        interestSaved: `⚠️ ${T('errInvalid', 'Enter a positive loan amount and term')}`,
        biweeklyPayment: '—', monthlyPayment: '—', payoffTime: '—', totalInterestMonthly: '—', totalInterestBiweekly: '—',
      }
    }
    const n = years * 12
    const r = rate / 100 / 12
    const m = amortPayment(amount, rate, n)
    // 月供计划:标准摊销
    let bal = amount, i1 = 0, months1 = 0
    while (bal > 0 && months1 < 720) { const int = bal * r; bal -= m - int; i1 += int; months1++ }
    // 双周计划:26 个半月供 = 13 个月供/年 → 月均 M + M/12 冲本金
    const pay = m + m / 12
    let bal2 = amount, i2 = 0, months2 = 0
    while (bal2 > 0 && months2 < 720) { const int = bal2 * r; bal2 -= pay - int; i2 += int; months2++ }
    return {
      interestSaved: fmtUSD(i1 - i2, 0),
      biweeklyPayment: `${fmtUSD(m / 2, 2)} / 2 ${T('weeksWord', 'weeks')}`,
      monthlyPayment: fmtUSD(m, 2),
      payoffTime: `${months2} ${T('monthsWord', 'months')} (${fmtNum(months2 / 12, 1)} ${T('yearsWord', 'yr')}) vs ${n} ${T('monthsWord', 'months')}`,
      totalInterestMonthly: fmtUSD(i1, 0),
      totalInterestBiweekly: fmtUSD(i2, 0),
    }
  },
  presets: [
    { label: '7% recent purchase', values: { amount: '360000', rate: '7', years: '30' } },
    { label: '3.5% 2021 lock', values: { amount: '360000', rate: '3.5', years: '30' } },
    { label: '15-yr at 5.5%', values: { amount: '240000', rate: '5.5', years: '15' } },
  ],
  chart: { kind: 'series', title: 'Loan balance: monthly vs biweekly' },
  series: (v) => {
    const amount = toNumStrict(v.amount)
    const rate = toNum(v.rate)
    const years = Math.round(toNum(v.years))
    if (!(amount > 0) || !(rate >= 0) || !(years > 0)) return null
    const n = years * 12
    const r = rate / 100 / 12
    const m = amortPayment(amount, rate, n)
    const pay = m + m / 12
    const xLabels: string[] = []
    const lineMonthly: number[] = []
    const lineBiweekly: number[] = []
    let b1 = amount, b2 = amount
    for (let mo = 0; mo <= n; mo++) {
      if (mo % 12 === 0) {
        xLabels.push(`Y${mo / 12}`)
        lineMonthly.push(Math.max(0, b1))
        lineBiweekly.push(Math.max(0, b2))
      }
      if (mo < n) {
        b1 -= m - b1 * r
        if (b2 > 0) b2 -= pay - b2 * r
      }
    }
    return {
      xLabels,
      lines: [
        { key: 'monthly', label: 'Monthly plan', color: 'var(--chart-muted)', points: lineMonthly },
        { key: 'biweekly', label: 'Biweekly plan', color: 'var(--chart-teal)', points: lineBiweekly, area: true },
      ],
      formatY: (n2) => fmtUSD(n2, 0),
    }
  },
  note: '🗓️ 26 half-payments a year equal 13 full monthly payments — the extra one goes straight to principal. You can replicate this free by adding 1/12 of your payment monthly; third-party biweekly servicers charge $300-500 for setup. Confirm extra payments are applied to principal, not held in escrow.',
})
