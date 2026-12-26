'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { hysaCalculatorL10n } from '@/lib/i18n/tools-l10n/hysa-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'hysa-calculator': hysaCalculatorL10n })

// ───────────────────────────────────────────
// HYSA Calculator(高收益储蓄账户计算器)
// ───────────────────────────────────────────
export const HysaCalculatorClient = makeCalculatorClient({
  slug: 'hysa-calculator',
  l10n: hysaCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Emergency Fund (4.2% APY)', values: { initial: '5000', monthly: '200', apy: '4.2', years: '2' } },
    { label: 'Aggressive Saver (4.4% APY)', values: { initial: '10000', monthly: '1000', apy: '4.4', years: '5' } },
    { label: 'Parking Cash (3.5% APY)', values: { initial: '25000', monthly: '0', apy: '3.5', years: '1' } },
  ],
  inputs: [
    { key: 'initial', label: 'Initial deposit', suffix: '$', default: '10000' },
    { key: 'monthly', label: 'Monthly deposit', suffix: '$', default: '500', slider: { min: 0, max: 5000, step: 50 } },
    { key: 'apy', label: 'APY (annual yield)', suffix: '%', default: '4.2', slider: { min: 0, max: 8, step: 0.05 } },
    { key: 'years', label: 'Time horizon', suffix: 'years', default: '5', slider: { min: 1, max: 30, step: 1 } },
  ],
  outputs: [
    { key: 'finalBalance', label: 'Final balance', highlight: true },
    { key: 'totalInterest', label: 'Interest earned', sublabel: 'Pure HYSA yield' },
    { key: 'totalDeposited', label: 'You deposited', sublabel: 'Initial + monthly' },
    { key: 'avgMonthlyInterest', label: 'Avg interest / month' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('hysa-calculator', locale, key, fb)
    const initial = toNum(v.initial)
    const monthly = toNum(v.monthly)
    const apy = toNum(v.apy)
    const years = toNum(v.years)
    if (initial < 0 || monthly < 0 || apy < 0 || years <= 0 || !Number.isFinite(initial) || !Number.isFinite(monthly) || !Number.isFinite(apy) || !Number.isFinite(years)) {
      return {
        finalBalance: `⚠️ ${T('errInvalid', 'Enter a valid time horizon and non-negative amounts')}`,
        totalInterest: '—', totalDeposited: '—', avgMonthlyInterest: '—',
      }
    }
    // APY 已是有效年化收益率:等效月增长率 r_m = (1 + APY)^(1/12) − 1,
    // 不再把 APY 当名义 APR 代入 (1 + APY/n)^(n·t)(否则随复利频率虚增收益)。
    const monthlyRate = Math.pow(1 + apy / 100, 1 / 12) - 1
    let bal = initial
    const months = Math.round(years * 12)
    for (let m = 0; m < months; m++) bal = bal * (1 + monthlyRate) + monthly
    const deposited = initial + monthly * months
    const interest = bal - deposited
    return {
      finalBalance: fmtUSD(bal, 0),
      totalInterest: fmtUSD(interest, 0),
      totalDeposited: fmtUSD(deposited, 0),
      avgMonthlyInterest: fmtUSD(interest / Math.max(1, months)),
    }
  },
  chart: [
    {
      title: 'Balance: Deposits vs Interest',
      centerLabel: 'Final',
      slices: [
        { valueKey: 'totalDeposited', label: 'You deposited (principal)', color: 'var(--chart-coral)' },
        { valueKey: 'totalInterest', label: 'Interest earned', color: 'var(--chart-teal)' },
      ],
    },
    { kind: 'series', title: 'HYSA Growth Over Time', titleKey: 'chartTitleGrowth' },
  ],
  // 逐年采样:累计余额 vs 累计存入,中间区域 = 复利利息
  series: (v) => {
    const initial = toNum(v.initial)
    const monthly = toNum(v.monthly)
    const apy = toNum(v.apy)
    const years = Math.round(toNum(v.years))
    if (!(initial >= 0) || !(monthly >= 0) || !(apy >= 0) || !(years > 0) || years > 60) return null
    const monthlyRate = Math.pow(1 + apy / 100, 1 / 12) - 1
    const balance: number[] = [initial]
    const deposited: number[] = [initial]
    const xLabels: string[] = ['Y0']
    let bal = initial
    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) bal = bal * (1 + monthlyRate) + monthly
      balance.push(bal)
      deposited.push(initial + monthly * 12 * y)
      xLabels.push(`Y${y}`)
    }
    return {
      xLabels,
      lines: [
        { key: 'balance', label: 'Account balance', color: 'var(--chart-teal)', points: balance, area: true },
        { key: 'deposited', label: 'Total deposited', color: 'var(--chart-coral)', points: deposited, dashed: true },
      ],
      highlightBetween: { a: 'deposited', b: 'balance', label: 'Compound interest' },
      formatY: (nn) => fmtUSD(nn, 0),
    }
  },
  note: '🏦 APY (annual percentage yield) already includes compounding, so effective growth follows (1 + APY)^t (equivalent monthly rate = (1 + APY)^(1/12) − 1) regardless of internal daily or monthly compounding. Rates are variable — treat projections as estimates, not guarantees. The 4.2% default is a typical top online-bank APY (Bankrate\'s best accounts ranged 3.95%-4.40% as of Dec 11, 2026; checked 2026-12).',
})
