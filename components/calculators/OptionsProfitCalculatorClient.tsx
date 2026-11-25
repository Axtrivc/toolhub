'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNumStrict } from '@/lib/format'
import { OptionsProfitCalculatorL10n } from '@/lib/i18n/tools-l10n/options-profit-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'options-profit-calculator': OptionsProfitCalculatorL10n })

// ───────────────────────────────────────────
// Options Profit Calculator(期权到期损益)
// ───────────────────────────────────────────
export const OptionsProfitCalculatorClient = makeCalculatorClient({
  slug: 'options-profit-calculator',
  l10n: OptionsProfitCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'pos', label: 'Position', default: 'longCall', options: [
      { label: 'Buy call', value: 'longCall' },
      { label: 'Sell call', value: 'shortCall' },
      { label: 'Buy put', value: 'longPut' },
      { label: 'Sell put', value: 'shortPut' },
    ]},
    { key: 'strike', label: 'Strike price', suffix: '$', default: '100', slider: { min: 1, max: 1000, step: 1 } },
    { key: 'premium', label: 'Premium per share', suffix: '$', default: '3.50', slider: { min: 0.05, max: 100, step: 0.05 } },
    { key: 'contracts', label: 'Contracts', default: '1', slider: { min: 1, max: 100, step: 1 } },
    { key: 'target', label: 'Stock price at expiry', suffix: '$', default: '110', slider: { min: 0, max: 1000, step: 1 } },
  ],
  outputs: [
    // highlight 落在主结果:工具名是"期权利润",主结果应是目标价下的损益金额
    // (与 crypto 的 netProfit、dca 的 finalValue 同一惯例);盈亏平衡点保留普通卡
    { key: 'plTarget', label: 'P/L at your target price', highlight: true },
    { key: 'breakeven', label: 'Breakeven at expiry' },
    { key: 'maxProfit', label: 'Max profit' },
    { key: 'maxLoss', label: 'Max loss' },
    { key: 'premiumStake', label: 'Premium paid / received' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('options-profit-calculator', locale, key, fb)
    const K = toNumStrict(v.strike)
    const prem = toNumStrict(v.premium)
    const contracts = Math.round(toNumStrict(v.contracts))
    const S = toNumStrict(v.target)
    if ([K, prem, contracts, S].some((n) => Number.isNaN(n)) || K <= 0 || prem <= 0 || contracts < 1 || S < 0) {
      return { breakeven: `⚠️ ${T('errInvalid', 'Enter valid strike, premium, contracts, and price')}`, plTarget: '—', maxProfit: '—', maxLoss: '—', premiumStake: '—' }
    }
    const mult = 100 * contracts
    const stake = prem * mult
    // 到期损益(欧式简化,不计手续费/提前指派)—— 价内按内在价值、价外归零:
    // long call (max(0,S−K)−prem)×mult | short call (prem−max(0,S−K))×mult
    // long put  (max(0,K−S)−prem)×mult | short put  (prem−max(0,K−S))×mult
    // (线性式只对价内成立;价外必须归零,否则多头亏损会越过权利金上限)
    let pl: number
    let be: number
    let maxP: string
    let maxL: string
    if (v.pos === 'longCall') {
      pl = (Math.max(0, S - K) - prem) * mult
      be = K + prem
      maxP = T('unlimited', 'Unlimited')
      maxL = fmtUSD(stake)
    } else if (v.pos === 'shortCall') {
      pl = (prem - Math.max(0, S - K)) * mult
      be = K + prem
      maxP = fmtUSD(stake)
      maxL = T('unlimited', 'Unlimited')
    } else if (v.pos === 'longPut') {
      pl = (Math.max(0, K - S) - prem) * mult
      be = K - prem
      maxP = fmtUSD((K - prem) * mult)
      maxL = fmtUSD(stake)
    } else {
      pl = (prem - Math.max(0, K - S)) * mult
      be = K - prem
      maxP = fmtUSD(stake)
      maxL = fmtUSD((K - prem) * mult)
    }
    return {
      breakeven: fmtUSD(be),
      plTarget: `${pl >= 0 ? '+' : '−'}${fmtUSD(Math.abs(pl))}`,
      maxProfit: maxP,
      maxLoss: maxL,
      premiumStake: `${(v.pos === 'longCall' || v.pos === 'longPut') ? '−' : '+'}${fmtUSD(stake)}`,
    }
  },
  presets: [
    { label: 'Long call', values: { pos: 'longCall', strike: '100', premium: '3.50', contracts: '1', target: '110' } },
    { label: 'Covered-style short call', values: { pos: 'shortCall', strike: '100', premium: '3.50', contracts: '1', target: '95' } },
    { label: 'Long put (hedge)', values: { pos: 'longPut', strike: '100', premium: '2.80', contracts: '2', target: '90' } },
    { label: 'Short put (income)', values: { pos: 'shortPut', strike: '100', premium: '2.80', contracts: '1', target: '105' } },
  ],
  chart: { kind: 'series', title: 'P/L across expiry prices' },
  series: (v) => {
    const K = toNumStrict(v.strike)
    const prem = toNumStrict(v.premium)
    const contracts = Math.round(toNumStrict(v.contracts))
    if ([K, prem, contracts].some((n) => Number.isNaN(n)) || K <= 0 || prem <= 0 || contracts < 1) return null
    const mult = 100 * contracts
    const lo = K * 0.7
    const hi = K * 1.3
    // 采样 13 点(而非 25):x 轴抽稀步长 ceil(13/4)=4 与 ceil(13/7)=2 都整除 12,
    // 末刻度不会因"强制补末点"与前一刻度相邻重叠($118$30 那类);拐点 S=K 落在
    // i=6(70+60×6/12=100)被精确采样,到期损益本就是单拐点折线,13 点即几何精确
    const n = 13
    const pts: number[] = []
    const xLabels: string[] = []
    for (let i = 0; i < n; i++) {
      const S = lo + ((hi - lo) * i) / (n - 1)
      let pl: number
      if (v.pos === 'longCall') pl = (Math.max(0, S - K) - prem) * mult
      else if (v.pos === 'shortCall') pl = (prem - Math.max(0, S - K)) * mult
      else if (v.pos === 'longPut') pl = (Math.max(0, K - S) - prem) * mult
      else pl = (prem - Math.max(0, K - S)) * mult
      pts.push(pl)
      xLabels.push(`$${Math.round(S)}`)
    }
    const zero = pts.map(() => 0)
    return {
      xLabels,
      lines: [
        { key: 'pl', label: 'P/L at expiry', color: 'var(--chart-coral)', points: pts, area: true },
        { key: 'zero', label: 'Breakeven', color: 'var(--chart-ink)', points: zero, dashed: true },
      ],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
  note: '🧾 US equity options cover 100 shares per contract. Figures are at expiration, before assignment/exercise fees and commissions — American-style early assignment (especially short calls before dividends) can change the story before expiry.',
})
