'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNumStrict } from '@/lib/format'
import { DcaCalculatorL10n } from '@/lib/i18n/tools-l10n/dca-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'dca-calculator': DcaCalculatorL10n })

// ───────────────────────────────────────────
// Dollar Cost Averaging Calculator(定投 vs 一次性)
// ───────────────────────────────────────────
export const DcaCalculatorClient = makeCalculatorClient({
  slug: 'dca-calculator',
  l10n: DcaCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'amount', label: 'Amount per contribution', suffix: '$', default: '500', slider: { min: 25, max: 5000, step: 25 } },
    { key: 'freq', label: 'Frequency', default: 'monthly', options: [
      { label: 'Weekly', value: 'weekly' },
      { label: 'Biweekly', value: 'biweekly' },
      { label: 'Monthly', value: 'monthly' },
    ]},
    { key: 'months', label: 'Total months', default: '12', slider: { min: 1, max: 120, step: 1 } },
    { key: 'startPrice', label: 'Price at start', suffix: '$', default: '100', slider: { min: 1, max: 1000, step: 1 } },
    { key: 'endPrice', label: 'Price at end', suffix: '$', default: '80', slider: { min: 1, max: 1000, step: 1 } },
  ],
  outputs: [
    { key: 'totalInvested', label: 'Total invested' },
    { key: 'sharesBought', label: 'Shares accumulated' },
    { key: 'avgCost', label: 'Average cost/share' },
    { key: 'finalValue', label: 'Portfolio value at end', highlight: true },
    { key: 'dcaPL', label: 'DCA profit / loss' },
    { key: 'lumpValue', label: 'Lump-sum value (same cash)' },
    { key: 'advantage', label: 'DCA vs lump sum' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('dca-calculator', locale, key, fb)
    const amount = toNumStrict(v.amount)
    const months = Math.round(toNumStrict(v.months))
    const start = toNumStrict(v.startPrice)
    const end = toNumStrict(v.endPrice)
    if ([amount, months, start, end].some((n) => Number.isNaN(n)) || amount <= 0 || months < 1 || start <= 0 || end <= 0) {
      return {
        totalInvested: '—', sharesBought: '—', avgCost: '—',
        finalValue: `⚠️ ${T('errInvalid', 'Enter positive amounts, prices, and at least 1 month')}`,
        dcaPL: '—', lumpValue: '—', advantage: '—',
      }
    }
    if (months > 480) {
      return {
        totalInvested: '—', sharesBought: '—', avgCost: '—',
        finalValue: `⚠️ ${T('errTooLong', 'Keep the horizon under 480 months')}`,
        dcaPL: '—', lumpValue: '—', advantage: '—',
      }
    }
    // 线性价格路径:start → end;每期买入 amount/price_i。
    const perYear = v.freq === 'weekly' ? 52 : v.freq === 'biweekly' ? 26 : 12
    const n = Math.max(1, Math.round((months * perYear) / 12))
    let sharesSum = 0
    for (let i = 0; i < n; i++) {
      const p = n === 1 ? start : start + ((end - start) * i) / (n - 1)
      sharesSum += amount / p
    }
    const invested = amount * n
    const avg = invested / sharesSum
    const final = sharesSum * end
    const dcaPL = final - invested
    const lumpShares = invested / start
    const lump = lumpShares * end
    const adv = final - lump
    return {
      totalInvested: fmtUSD(invested),
      sharesBought: fmtNum(sharesSum, 4),
      avgCost: fmtUSD(avg),
      finalValue: fmtUSD(final),
      dcaPL: `${dcaPL >= 0 ? '+' : '−'}${fmtUSD(Math.abs(dcaPL))}`,
      lumpValue: fmtUSD(lump),
      advantage: adv >= 0
        ? `+${fmtUSD(adv)} ${T('dcaWins', 'DCA wins')}`
        : `−${fmtUSD(Math.abs(adv))} ${T('lumpWins', 'Lump sum wins')}`,
    }
  },
  presets: [
    { label: 'Falling market', values: { amount: '500', freq: 'monthly', months: '12', startPrice: '100', endPrice: '70' } },
    { label: 'Rising market', values: { amount: '500', freq: 'monthly', months: '12', startPrice: '100', endPrice: '160' } },
    { label: '5-year grind down', values: { amount: '300', freq: 'monthly', months: '60', startPrice: '200', endPrice: '120' } },
  ],
  chart: { kind: 'series', title: 'Portfolio value: DCA vs lump sum' },
  series: (v) => {
    const amount = toNumStrict(v.amount)
    const months = Math.round(toNumStrict(v.months))
    const start = toNumStrict(v.startPrice)
    const end = toNumStrict(v.endPrice)
    if ([amount, months, start, end].some((n) => Number.isNaN(n)) || amount <= 0 || months < 1 || months > 480 || start <= 0 || end <= 0) return null
    const perYear = v.freq === 'weekly' ? 52 : v.freq === 'biweekly' ? 26 : 12
    const n = Math.max(1, Math.round((months * perYear) / 12))
    const lumpShares = (amount * n) / start
    const dcaPts: number[] = []
    const lumpPts: number[] = []
    const xLabels: string[] = []
    let sharesSum = 0
    // 最多采样 ~40 期(保留端点),避免 480 个月的周投画 2000+ 点
    const step = Math.max(1, Math.floor(n / 40))
    for (let i = 0; i < n; i++) {
      const p = n === 1 ? start : start + ((end - start) * i) / (n - 1)
      sharesSum += amount / p
      if (i % step === 0 || i === n - 1) {
        dcaPts.push(sharesSum * p)
        lumpPts.push(lumpShares * p)
        const monthMark = Math.round((i / perYear) * 12)
        xLabels.push(`M${monthMark}`)
      }
    }
    // 单期场景(monthly × 1 个月只买 1 次)只采到 1 个点,LineAreaChart 视为
    // n<2 不可成线而落到空态文案;补一个期初 $0 点(买入前的真实组合价值)保证成图
    if (dcaPts.length < 2) {
      dcaPts.unshift(0)
      lumpPts.unshift(0)
      xLabels.unshift('M0')
      if (xLabels.length === 2 && xLabels[1] === 'M0') xLabels[1] = 'M1'
    }
    return {
      xLabels,
      lines: [
        { key: 'dca', label: 'DCA strategy', color: 'var(--chart-teal)', points: dcaPts, area: true },
        { key: 'lump', label: 'Lump sum day one', color: 'var(--chart-coral)', points: lumpPts },
      ],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
  note: '📈 The price path is assumed linear between your start and end prices, so "average cost" here is the honest arithmetic of a one-way slide. Real markets zig-zag — volatility between the endpoints is exactly what lowers a real DCA average cost below this. Frequencies: weekly = 52 buys a year, every 2 weeks = 26, monthly = 12.',
})
