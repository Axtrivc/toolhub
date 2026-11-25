'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { creditCardMinimumPaymentCalculatorL10n } from '@/lib/i18n/tools-l10n/credit-card-minimum-payment-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'credit-card-minimum-payment-calculator': creditCardMinimumPaymentCalculatorL10n })

export const CreditCardMinimumCalculatorClient = makeCalculatorClient({
  slug: 'credit-card-minimum-payment-calculator',
  l10n: creditCardMinimumPaymentCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'balance', label: 'Current balance', suffix: '$', default: '5000' },
    { key: 'apr', label: 'APR', suffix: '%', default: '19.99', slider: { min: 0, max: 36, step: 0.1 } },
    { key: 'minPct', label: 'Minimum payment %', suffix: '%', default: '2', slider: { min: 1, max: 5, step: 0.1 } },
  ],
  outputs: [
    { key: 'minPayment', label: 'Minimum payment', highlight: true },
    { key: 'interest', label: 'Interest this month' },
    { key: 'principal', label: 'Goes to principal' },
    { key: 'payoff', label: 'Payoff time (minimums only)' },
    { key: 'totalInterest', label: 'Total interest (minimums only)' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('credit-card-minimum-payment-calculator', locale, key, fb)
    const bal = toNum(v.balance)
    const monthlyRate = toNum(v.apr) / 100 / 12
    const interest = bal * monthlyRate
    const minPct = toNum(v.minPct) / 100
    // 负余额/负 APR/负比例会输出负利息等垃圾结果,统一拦截
    if (bal < 0 || toNum(v.apr) < 0 || minPct < 0) {
      return {
        minPayment: `⚠️ ${T('errNonNegative', 'Balance, APR and minimum % cannot be negative')}`,
        interest: '—',
        principal: '—',
        payoff: '—',
        totalInterest: '—',
      }
    }
    // 余额为 0/负时最低还款为 0(无 $25 下限),否则环形图会把 $25 全画进本金;
    // $25 下限同时封顶到余额:余额 $20 时最低还款就是 $20,不能要求还 $25
    const minPayment = bal <= 0 ? 0 : Math.min(bal, Math.max(25, bal * minPct)) // 多数银行最低 $25

    // 只还最低还款的摊销:月利率 = APR/12,月供 = max($25, 余额×最低%) 且不超过
    // 当月余额+利息;月供 ≤ 利息时余额永远减不下去,600 个月上限防死循环
    let months = 0
    let totalInt = 0
    let b = bal
    let paidOff = bal <= 0
    while (b > 0.005 && months < 600) {
      const int = b * monthlyRate
      const pay = Math.min(b + int, Math.max(25, b * minPct))
      totalInt += int
      b = b + int - pay
      months++
      if (b <= 0.005) {
        paidOff = true
        break
      }
    }
    return {
      minPayment: fmtUSD(minPayment),
      interest: fmtUSD(interest),
      principal: fmtUSD(Math.max(0, minPayment - interest)),
      payoff: bal <= 0
        ? T('monthsN', '{n} months').replace('{n}', '0')
        : paidOff
          ? T('monthsN', '{n} months').replace('{n}', String(months))
          : T('payoffOverLimit', '> 600 months'),
      totalInterest: paidOff ? fmtUSD(totalInt) : '—',
    }
  },
  note: '💳 Minimum payments barely cover interest — paying only the minimum means decades to pay off. Pay more whenever possible.',
  chart: [
    {
      title: 'Where Your Minimum Payment Goes',
      centerLabel: 'Payment',
      slices: [
        { valueKey: 'interest', label: 'Interest', color: 'var(--chart-ink)' },
        { valueKey: 'principal', label: 'Principal', color: 'var(--chart-teal)' },
      ],
    },
    { kind: 'series', title: 'Balance on Minimums Only', titleKey: 'chartTitleBalance' },
    { kind: 'compare', title: 'Minimums vs +$50 a Month', titleKey: 'chartTitleCompare' },
  ],
  // 堆叠对比:只还最低 vs 每月多还 $50 的 本金/利息 构成(与 compute 同式模拟)
  compare: (v) => {
    const bal = toNum(v.balance)
    const monthlyRate = toNum(v.apr) / 100 / 12
    const minPct = toNum(v.minPct) / 100
    if (!(bal > 0) || monthlyRate < 0 || minPct <= 0) return null
    const simulate = (extra: number) => {
      let b = bal
      let totalInt = 0
      let m = 0
      while (b > 0.005 && m < 600) {
        const int = b * monthlyRate
        const pay = Math.min(b + int, Math.max(25, b * minPct) + extra)
        totalInt += int
        b = b + int - pay
        m++
      }
      return { paidOff: b <= 0.005, totalInt }
    }
    const minOnly = simulate(0)
    const plus50 = simulate(50)
    if (!minOnly.paidOff || !plus50.paidOff) return null
    return {
      rows: [
        {
          label: 'Minimums only',
          segments: [
            { label: 'Principal', value: bal, color: 'var(--chart-coral)' },
            { label: 'Interest', value: minOnly.totalInt, color: 'var(--chart-ink)' },
          ],
        },
        {
          label: 'Pay $50 more',
          segments: [
            { label: 'Principal', value: bal, color: 'var(--chart-coral)' },
            { label: 'Interest', value: plus50.totalInt, color: 'var(--chart-ink)' },
          ],
        },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  // 只还最低还款的余额拖尾曲线(与 compute 同式:$25 下限、≤当月本息、600 月上限)
  series: (v) => {
    const start = toNum(v.balance)
    const monthlyRate = toNum(v.apr) / 100 / 12
    const minPct = toNum(v.minPct) / 100
    if (!(start > 0) || monthlyRate < 0 || minPct <= 0) return null
    const points: number[] = [start]
    const xLabels: string[] = ['M0']
    let b = start
    let m = 0
    while (b > 0.005 && m < 600) {
      const int = b * monthlyRate
      const pay = Math.min(b + int, Math.max(25, b * minPct))
      b = b + int - pay
      m++
      points.push(Math.max(0, b))
      xLabels.push(`M${m}`)
    }
    if (b > 0.005) return null // 600 月都还不完(月供≤利息):不出图
    return {
      xLabels,
      lines: [{ key: 'balance', label: 'Remaining balance', color: 'var(--chart-ink)', points, area: true }],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
})
