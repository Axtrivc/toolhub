'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import type { SeriesData } from '@/lib/calculator-types'
import { fmtNum, fmtUSD, toNumStrict } from '@/lib/format'
import { DividendCalculatorL10n } from '@/lib/i18n/tools-l10n/dividend-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'dividend-calculator': DividendCalculatorL10n })

// ───────────────────────────────────────────
// Dividend Calculator(股息与 DRIP 投影)
// ───────────────────────────────────────────
export const DividendCalculatorClient = makeCalculatorClient({
  slug: 'dividend-calculator',
  l10n: DividendCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'shares', label: 'Shares owned', default: '200', slider: { min: 1, max: 5000, step: 10 } },
    { key: 'price', label: 'Share price', suffix: '$', default: '50', slider: { min: 1, max: 500, step: 1 } },
    { key: 'dps', label: 'Annual dividend/share', suffix: '$', default: '2.40', slider: { min: 0, max: 20, step: 0.05 } },
    { key: 'growth', label: 'Dividend growth', suffix: '%/yr', default: '3', slider: { min: 0, max: 12, step: 0.5 } },
    { key: 'drip', label: 'Reinvest dividends', default: 'yes', options: [
      { label: 'Yes (DRIP)', value: 'yes' },
      { label: 'No (take cash)', value: 'no' },
    ]},
    { key: 'years', label: 'Years to project', suffix: 'yrs', default: '10', slider: { min: 1, max: 30, step: 1 } },
  ],
  outputs: [
    { key: 'annualIncome', label: 'Year-1 dividend income', highlight: true },
    { key: 'yieldPct', label: 'Dividend yield' },
    { key: 'monthlyAvg', label: 'Average per month' },
    { key: 'endIncome', label: 'Annual income in final year' },
    { key: 'cumDividends', label: 'Total dividends collected' },
    { key: 'dripShares', label: 'Shares added by DRIP' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('dividend-calculator', locale, key, fb)
    const shares = toNumStrict(v.shares)
    const price = toNumStrict(v.price)
    const dps = toNumStrict(v.dps)
    const growth = toNumStrict(v.growth)
    const years = Math.round(toNumStrict(v.years))
    if ([shares, price, dps, growth, years].some((n) => Number.isNaN(n)) || shares <= 0 || price <= 0 || dps < 0 || years < 1 || years > 40) {
      return {
        annualIncome: `⚠️ ${T('errInvalid', 'Enter positive shares and price, and 1-40 years')}`,
        yieldPct: '—', monthlyAvg: '—', endIncome: '—', cumDividends: '—', dripShares: '—',
      }
    }
    // 增长率下界:滑杆 min=0,但数字输入框透传原文不回夹;负增长会算出
    // 负股息收入/负累计等无意义结果,必须显式报错(恒定派息应填 0)
    if (growth < 0) {
      return {
        annualIncome: `⚠️ ${T('errGrowth', 'Dividend growth cannot be negative — use 0% for a flat payout')}`,
        yieldPct: '—', monthlyAvg: '—', endIncome: '—', cumDividends: '—', dripShares: '—',
      }
    }
    // 年度复利模型:每年股息 = 持股 × 每股股息;DRIP 把当年股息按当前价买入新股;
    // 股价假设恒定(只投影收入复利,不预测股价),每股股息按 growth 复利增长。
    const drip = v.drip !== 'no'
    let sh = shares
    let d = dps
    let cum = 0
    let lastInc = 0
    for (let y = 1; y <= years; y++) {
      const inc = sh * d
      lastInc = inc
      cum += inc
      if (drip) sh += inc / price
      d *= 1 + growth / 100
    }
    return {
      annualIncome: fmtUSD(shares * dps),
      yieldPct: `${fmtNum((dps / price) * 100, 2)}%`,
      monthlyAvg: fmtUSD((shares * dps) / 12),
      endIncome: fmtUSD(lastInc),
      cumDividends: fmtUSD(cum),
      dripShares: drip ? `${fmtNum(sh - shares, 1)} ${T('unit.shares', 'shares')}` : T('dripOff', 'DRIP off'),
    }
  },
  presets: [
    { label: 'Dividend aristocrat', values: { shares: '100', price: '90', dps: '2.70', growth: '5', drip: 'yes', years: '20' } },
    { label: 'High-yield REIT', values: { shares: '500', price: '20', dps: '1.60', growth: '1', drip: 'no', years: '10' } },
    { label: 'Monthly income plan', values: { shares: '1000', price: '25', dps: '1.00', growth: '2', drip: 'yes', years: '15' } },
  ],
  chart: { kind: 'series', title: 'Cumulative dividends: DRIP vs cash' },
  series: (v) => {
    const shares = toNumStrict(v.shares)
    const price = toNumStrict(v.price)
    const dps = toNumStrict(v.dps)
    const growth = toNumStrict(v.growth)
    const years = Math.round(toNumStrict(v.years))
    if ([shares, price, dps, growth, years].some((n) => Number.isNaN(n)) || shares <= 0 || price <= 0 || dps < 0 || growth < 0 || years < 1 || years > 40) return null
    const drip = v.drip !== 'no'
    let sh = shares
    let d = dps
    let cumDrip = 0
    let cumCash = 0
    const dripPts: number[] = [0]
    const cashPts: number[] = [0]
    const xLabels = ['Y0']
    for (let y = 1; y <= years; y++) {
      const inc = sh * d
      cumDrip += inc
      cumCash += shares * d
      if (drip) sh += inc / price
      d *= 1 + growth / 100
      dripPts.push(cumDrip)
      cashPts.push(cumCash)
      xLabels.push(`Y${y}`)
    }
    // DRIP 关闭时两条累计曲线完全重合,只画「取现」一条,避免图例误标 "With DRIP"
    const lines: SeriesData['lines'] = drip
      ? [
          { key: 'drip', label: 'With DRIP', color: 'var(--chart-teal)', points: dripPts, area: true },
          { key: 'cash', label: 'Dividends as cash', color: 'var(--chart-coral)', points: cashPts },
        ]
      : [{ key: 'cash', label: 'Dividends as cash', color: 'var(--chart-teal)', points: cashPts }]
    return { xLabels, lines, formatY: (n) => fmtUSD(n, 0) }
  },
  note: '💵 Most US payers distribute quarterly — enter the annual dividend per share (quarterly × 4). The DRIP projection compounds annually at a constant share price; it shows the power of reinvested income, not a price forecast.',
})
