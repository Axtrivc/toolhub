'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { rentVsBuyCalculatorL10n } from '@/lib/i18n/tools-l10n/rent-vs-buy-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'rent-vs-buy-calculator': rentVsBuyCalculatorL10n })

export const RentVsBuyCalculatorClient = makeCalculatorClient({
  slug: 'rent-vs-buy-calculator',
  l10n: rentVsBuyCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'home', label: 'Home price', suffix: '$', default: '400000' },
    { key: 'rent', label: 'Comparable rent', suffix: '$/mo', default: '2000' },
    { key: 'down', label: 'Down payment', suffix: '%', default: '20', slider: { min: 0, max: 100, step: 1 } },
    { key: 'rate', label: 'Mortgage rate', suffix: '%', default: '7.2', slider: { min: 0, max: 15, step: 0.05 } },
    { key: 'term', label: 'Loan term', suffix: 'years', default: '30', slider: { min: 5, max: 40, step: 5 } },
    { key: 'years', label: 'Years in home', default: '7', slider: { min: 1, max: 40, step: 1 } },
  ],
  outputs: [
    { key: 'buyTotal', label: 'Net cost to buy', sublabel: 'Down + payments − sale equity' },
    { key: 'rentTotal', label: 'Total cost to rent', sublabel: 'Rent over the holding period' },
    { key: 'winner', label: 'Cheaper option', highlight: true },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('rent-vs-buy-calculator', locale, key, fb)
    const home = toNum(v.home)
    const rent = toNum(v.rent)
    const downPct = toNum(v.down)
    const down = (home * downPct) / 100
    const loan = Math.max(0, home - down)
    const rate = toNum(v.rate) / 100 / 12
    const holdYears = toNum(v.years)
    const termYears = toNum(v.term)
    if (holdYears <= 0 || termYears <= 0) return { buyTotal: `⚠️ ${T('errYears', 'Enter years greater than 0')}`, rentTotal: '—', winner: '—' }
    // 月供按整个贷款期限(如 30 年)摊销,而不是按持有年数
    const loanMonths = Math.round(termYears * 12)
    let monthly: number
    if (rate === 0) monthly = loan / loanMonths
    else {
      const f = Math.pow(1 + rate, loanMonths)
      monthly = (loan * rate * f) / (f - 1)
    }
    // 持有期内逐月模拟;上限保护 60 年(720 个月)
    const months = Math.min(Math.round(holdYears * 12), 720)
    let balance = loan
    let paid = 0
    for (let i = 0; i < months && balance > 0; i++) {
      balance += balance * rate
      const pay = Math.min(monthly, balance)
      balance -= pay
      paid += pay
    }
    // 购房净成本 = 首付 + 持有期内已付月供(含利息) − 期末净值(期末房价 − 剩余本金)
    const endingEquity = Math.max(0, home - balance)
    const buyTotal = down + paid - endingEquity
    const rentTotal = rent * months
    return {
      buyTotal: fmtUSD(buyTotal, 0),
      rentTotal: fmtUSD(rentTotal, 0),
      winner: buyTotal < rentTotal
        ? T('winnerBuying', 'Buying (~{amount} cheaper)').replace('{amount}', fmtUSD(rentTotal - buyTotal, 0))
        : T('winnerRenting', 'Renting (~{amount} cheaper)').replace('{amount}', fmtUSD(buyTotal - rentTotal, 0)),
    }
  },
  note: '🏠 Net cost to buy = down payment + mortgage payments made while living there − equity recovered at sale (home value − remaining loan balance). Simplified — excludes taxes, maintenance, appreciation, and opportunity cost of investing. Use as a rough first-pass comparison. Default rate ≈ Freddie Mac PMMS 30-year fixed average (7.23% as of Dec 10, 2026; checked 2026-12).',
  chart: { kind: 'series', title: 'Cumulative Cost: Rent vs Buy' },
  // 累计成本交叉曲线:逐年采样,买入累计净成本(首付+已付月供−当年净值)
  // vs 租房累计租金;两条线的交点即"住满 N 年后买房更划算"的临界年。
  series: (v) => {
    const home = toNum(v.home)
    const rent = toNum(v.rent)
    const downPct = toNum(v.down)
    const down = (home * downPct) / 100
    const loan = Math.max(0, home - down)
    const rate = toNum(v.rate) / 100 / 12
    const holdYears = toNum(v.years)
    const termYears = toNum(v.term)
    if (!(home > 0) || !(rent > 0) || !(holdYears > 0) || !(termYears > 0) || downPct < 0 || downPct > 100) return null
    const loanMonths = Math.round(termYears * 12)
    let monthly: number
    if (rate === 0) monthly = loan / loanMonths
    else {
      const f = Math.pow(1 + rate, loanMonths)
      monthly = (loan * rate * f) / (f - 1)
    }
    const years = Math.min(Math.ceil(holdYears), 60)
    const buyPts: number[] = []
    const rentPts: number[] = []
    const xLabels: string[] = []
    let balance = loan
    let paid = 0
    for (let y = 0; y <= years; y++) {
      if (y > 0) {
        for (let m = 0; m < 12 && balance > 0; m++) {
          balance += balance * rate
          const pay = Math.min(monthly, balance)
          balance -= pay
          paid += pay
        }
      }
      buyPts.push(Math.max(0, down + paid - Math.max(0, home - balance)))
      rentPts.push(rent * 12 * y)
      xLabels.push(`Y${y}`)
    }
    return {
      xLabels,
      lines: [
        { key: 'rent', label: 'Renting (cumulative)', color: 'var(--chart-coral)', points: rentPts },
        { key: 'buy', label: 'Buying (net cost)', color: 'var(--chart-teal)', points: buyPts },
      ],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
})
