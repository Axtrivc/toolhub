'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum, toNumStrict } from '@/lib/format'
import { HouseFlipCalculatorL10n } from '@/lib/i18n/tools-l10n/house-flip-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'house-flip-calculator': HouseFlipCalculatorL10n })

// ───────────────────────────────────────────
// House Flip Calculator(翻新倒卖)
// ───────────────────────────────────────────
export const HouseFlipCalculatorClient = makeCalculatorClient({
  slug: 'house-flip-calculator',
  l10n: HouseFlipCalculatorL10n,
  inputs: [
    { key: 'arv', label: 'After-repair value (ARV)', suffix: '$', default: '450000', slider: { min: 50000, max: 2000000, step: 5000 } },
    { key: 'offer', label: 'Your purchase offer', suffix: '$', default: '240000', slider: { min: 0, max: 1500000, step: 5000 } },
    { key: 'repairs', label: 'Repair budget', suffix: '$', default: '60000', slider: { min: 0, max: 500000, step: 2500 } },
    { key: 'rehabMonths', label: 'Rehab timeline', suffix: 'mo', default: '6', slider: { min: 1, max: 24, step: 1 } },
    { key: 'holdingMonthly', label: 'Monthly holding costs', suffix: '$', default: '1200', slider: { min: 0, max: 10000, step: 50 } },
    { key: 'buyPct', label: 'Buying closing costs', suffix: '%', default: '3', slider: { min: 0, max: 8, step: 0.1 } },
    { key: 'sellPct', label: 'Selling costs (commissions +)', suffix: '%', default: '7', slider: { min: 0, max: 10, step: 0.1 } },
  ],
  outputs: [
    { key: 'maxPurchase', label: '70% rule max price', highlight: true },
    { key: 'profit', label: 'Projected profit' },
    { key: 'roi', label: 'Return on investment' },
    { key: 'totalCost', label: 'All-in project cost' },
    { key: 'verdict', label: 'Your offer vs 70% rule' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('house-flip-calculator', locale, key, fb)
    const arv = toNumStrict(v.arv)
    const offer = toNumStrict(v.offer)
    const repairs = toNum(v.repairs)
    const rehabMonths = toNum(v.rehabMonths)
    const holdingMonthly = toNum(v.holdingMonthly)
    const buyPct = toNum(v.buyPct)
    const sellPct = toNum(v.sellPct)
    if (!(arv > 0) || offer < 0 || repairs < 0 || !(rehabMonths > 0) || holdingMonthly < 0 || buyPct < 0 || sellPct < 0) {
      return {
        maxPurchase: `⚠️ ${T('errInvalid', 'Enter a positive ARV and non-negative other values')}`,
        profit: '—', roi: '—', totalCost: '—', verdict: '—',
        _buy: '—', _rep: '—', _hold: '—', _bc: '—', _sc: '—', _prof: '—',
      }
    }
    const maxPurchase = 0.7 * arv - repairs
    const buyClosing = (offer * buyPct) / 100
    const sellClosing = (arv * sellPct) / 100
    const holding = holdingMonthly * rehabMonths
    const totalCost = offer + repairs + holding + buyClosing + sellClosing
    const profit = arv - totalCost
    const cashInvested = offer + repairs + holding + buyClosing
    const roi = cashInvested > 0 ? (profit / cashInvested) * 100 : NaN
    const gap = offer - maxPurchase
    return {
      maxPurchase: fmtUSD(maxPurchase, 0),
      profit: fmtUSD(profit, 0),
      // cashInvested=0(offer/repairs/holding 全为滑块最小值 0)时 roi=NaN,
      // fmtNum(NaN)='—' 会渲染成悬挂的 "—%" —— 与同批 rental 工具的
      // cashOnCash 守卫对齐:无现金投入时给干净占位
      roi: cashInvested > 0 ? `${fmtNum(roi, 1)}%` : '—',
      totalCost: fmtUSD(totalCost, 0),
      verdict: gap <= 0
        ? `✅ ${fmtUSD(-gap, 0)} ${T('underCap', 'under the cap')}`
        : `⚠️ ${fmtUSD(gap, 0)} ${T('overCap', 'over the cap')}`,
      _buy: fmtUSD(offer, 2),
      _rep: fmtUSD(repairs, 2),
      _hold: fmtUSD(holding, 2),
      _bc: fmtUSD(buyClosing, 2),
      _sc: fmtUSD(sellClosing, 2),
      _prof: profit > 0 ? fmtUSD(profit, 2) : '0',
    }
  },
  presets: [
    { label: 'Cosmetic flip', values: { arv: '450000', offer: '270000', repairs: '60000', rehabMonths: '6', holdingMonthly: '1200', buyPct: '3', sellPct: '7' } },
    { label: 'Full gut rehab', values: { arv: '450000', offer: '210000', repairs: '120000', rehabMonths: '10', holdingMonthly: '1600', buyPct: '3', sellPct: '7' } },
    { label: 'Light refresh', values: { arv: '300000', offer: '200000', repairs: '25000', rehabMonths: '3', holdingMonthly: '900', buyPct: '2.5', sellPct: '7' } },
  ],
  chart: {
    title: 'How the ARV splits',
    slices: [
      { valueKey: '_buy', label: 'Purchase', color: 'var(--chart-coral)' },
      { valueKey: '_rep', label: 'Repairs', color: 'var(--chart-amber)' },
      { valueKey: '_hold', label: 'Holding', color: 'var(--chart-rust)' },
      { valueKey: '_bc', label: 'Buying costs', color: 'var(--chart-muted)' },
      { valueKey: '_sc', label: 'Selling costs', color: 'var(--chart-ink)' },
      { valueKey: '_prof', label: 'Profit', color: 'var(--chart-teal)' },
    ],
    centerLabel: 'ARV',
  },
  note: '🔧 The 70% rule — pay at most 70% of ARV minus repairs — prices in hard-money interest and the risk of a rehab running over. This deal at $270k is $15k over the cap yet still projects $73k profit: the rule is a discipline, not a law. Budget selling costs at 6-10% (commissions + transfer taxes + concessions) and always add a 15-20% rehab contingency.',
})
