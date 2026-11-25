'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { creditCardPayoffCalculatorL10n } from '@/lib/i18n/tools-l10n/credit-card-payoff-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'credit-card-payoff-calculator': creditCardPayoffCalculatorL10n })

export const CreditCardPayoffCalculatorClient = makeCalculatorClient({
  slug: 'credit-card-payoff-calculator',
  l10n: creditCardPayoffCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'balance', label: 'Current balance', suffix: '$', default: '5000' },
    { key: 'apr', label: 'Annual rate (APR)', suffix: '%', default: '19.99', slider: { min: 0, max: 36, step: 0.1 } },
    { key: 'payment', label: 'Monthly payment', suffix: '$', default: '200', slider: { min: 25, max: 1000, step: 25 } },
  ],
  outputs: [
    { key: 'months', label: 'Time to pay off', highlight: true },
    { key: 'total', label: 'Total paid' },
    { key: 'interest', label: 'Total interest' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('credit-card-payoff-calculator', locale, key, fb)
    let balance = toNum(v.balance)
    const apr = toNum(v.apr)
    const monthlyRate = apr / 100 / 12
    const payment = toNum(v.payment)
    // 负余额/负 APR 会绕过「payment <= 利息」守卫并输出荒谬结果
    // (balance<0 时循环不执行却显示 "总利息 $5,000"),与同批 auto-loan/APY 一致拦截
    if (balance < 0 || apr < 0 || payment < 0) {
      return {
        months: `⚠️ ${T('errNonNegative', 'Balance, APR and monthly payment must be non-negative')}`,
        total: '—',
        interest: '—',
        principal: '—',
      }
    }
    const minInterest = balance * monthlyRate
    if (payment <= minInterest) {
      return {
        months: `⚠️ ${T('errPaymentTooLow', 'Payment too low (must cover interest)')}`,
        total: '—',
        interest: '—',
        principal: '—',
      }
    }
    let months = 0
    let totalPaid = 0
    while (balance > 0 && months < 1200) {
      const interest = balance * monthlyRate
      balance += interest
      const pay = Math.min(payment, balance)
      balance -= pay
      totalPaid += pay
      months++
    }
    if (balance > 0) {
      return {
        months: `⚠️ ${T('errNotPaidOff', 'Not paid off within 100 years at this payment')}`,
        total: fmtUSD(totalPaid, 0),
        interest: fmtUSD(totalPaid - toNum(v.balance), 0),
        principal: fmtUSD(toNum(v.balance), 0),
      }
    }
    // <12 个月只显示月数;≥12 个月补年数(取整)且单复数正确(1 yr / 2 yrs)
    let monthsLabel: string
    if (months < 12) {
      monthsLabel = months === 1
        ? T('monthsOne', '1 month')
        : T('monthsN', '{m} months').replace('{m}', String(months))
    } else {
      const yrs = Math.max(1, Math.round(months / 12))
      const yrsLabel = yrs === 1
        ? T('yrOne', '1 yr')
        : T('yrsN', '{y} yrs').replace('{y}', String(yrs))
      monthsLabel = T('monthsYrs', '{m} months ({y})')
        .replace('{m}', String(months))
        .replace('{y}', yrsLabel)
    }
    return {
      months: monthsLabel,
      total: fmtUSD(totalPaid, 0),
      interest: fmtUSD(totalPaid - toNum(v.balance), 0),
      principal: fmtUSD(toNum(v.balance), 0),
    }
  },
  note: '💳 Minimum payments can take decades. Paying more than the minimum saves dramatically on interest.',
  chart: [
    {
      title: 'Total Paid: Principal vs Interest',
      centerLabel: 'Total',
      slices: [
        { valueKey: 'principal', label: 'Principal (what you borrowed)', color: 'var(--chart-teal)' },
        { valueKey: 'interest', label: 'Interest (cost of borrowing)', color: 'var(--chart-ink)' },
      ],
    },
    {
      kind: 'series',
      title: 'Balance as You Pay It Off',
      titleKey: 'chartTitleBalance',
    },
  ],
  // 余额递减曲线:逐月模拟(与 compute 同式),月度采样点过多时图内自动抽稀
  series: (v) => {
    let balance = toNum(v.balance)
    const apr = toNum(v.apr)
    const monthlyRate = apr / 100 / 12
    const payment = toNum(v.payment)
    if (!(balance > 0) || apr < 0 || payment <= 0 || payment <= balance * monthlyRate) return null
    const points: number[] = [balance]
    const xLabels: string[] = ['M0']
    let m = 0
    while (balance > 0 && m < 1200) {
      balance += balance * monthlyRate
      balance -= Math.min(payment, balance)
      m++
      points.push(Math.max(0, balance))
      xLabels.push(`M${m}`)
    }
    if (balance > 0) return null
    return {
      xLabels,
      lines: [{ key: 'balance', label: 'Remaining balance', color: 'var(--chart-ink)', points, area: true }],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
})
