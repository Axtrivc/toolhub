'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNumStrict } from '@/lib/format'
import { StockAverageCalculatorL10n } from '@/lib/i18n/tools-l10n/stock-average-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'stock-average-calculator': StockAverageCalculatorL10n })

// ───────────────────────────────────────────
// Stock Average Down Calculator(多笔买入加权成本)
// ───────────────────────────────────────────
export const StockAverageCalculatorClient = makeCalculatorClient({
  slug: 'stock-average-calculator',
  l10n: StockAverageCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'q1', label: 'Lot 1 shares', default: '100', slider: { min: 0, max: 2000, step: 10 } },
    { key: 'p1', label: 'Lot 1 price', suffix: '$', default: '48', slider: { min: 0.5, max: 1000, step: 0.5 } },
    { key: 'q2', label: 'Lot 2 shares', default: '100', slider: { min: 0, max: 2000, step: 10 } },
    { key: 'p2', label: 'Lot 2 price', suffix: '$', default: '38', slider: { min: 0.5, max: 1000, step: 0.5 } },
    { key: 'q3', label: 'Lot 3 shares', default: '50', slider: { min: 0, max: 2000, step: 10 } },
    { key: 'p3', label: 'Lot 3 price', suffix: '$', default: '30', slider: { min: 0.5, max: 1000, step: 0.5 } },
    { key: 'q4', label: 'Lot 4 shares', default: '0', slider: { min: 0, max: 2000, step: 10 } },
    { key: 'p4', label: 'Lot 4 price', suffix: '$', default: '0', slider: { min: 0, max: 1000, step: 0.5 } },
    { key: 'fee', label: 'Commission per order', suffix: '$', default: '0', slider: { min: 0, max: 30, step: 0.5 } },
    { key: 'current', label: 'Current share price', suffix: '$', default: '36', slider: { min: 0.5, max: 1000, step: 0.5 } },
  ],
  outputs: [
    { key: 'avgCost', label: 'Average cost per share', highlight: true },
    { key: 'totalShares', label: 'Total shares' },
    { key: 'totalCost', label: 'Total cost incl. fees' },
    { key: 'currentValue', label: 'Current market value' },
    { key: 'plTotal', label: 'Unrealized P/L' },
    { key: 'plPct', label: 'P/L percentage' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('stock-average-calculator', locale, key, fb)
    const lots = [
      { q: toNumStrict(v.q1), p: toNumStrict(v.p1) },
      { q: toNumStrict(v.q2), p: toNumStrict(v.p2) },
      { q: toNumStrict(v.q3), p: toNumStrict(v.p3) },
      { q: toNumStrict(v.q4), p: toNumStrict(v.p4) },
    ]
    const fee = toNumStrict(v.fee)
    const current = toNumStrict(v.current)
    if (lots.some((l) => Number.isNaN(l.q) || Number.isNaN(l.p)) || Number.isNaN(fee) || Number.isNaN(current)) {
      return { avgCost: `⚠️ ${T('errInvalid', 'Enter valid share counts and prices')}`, totalShares: '—', totalCost: '—', currentValue: '—', plTotal: '—', plPct: '—' }
    }
    if (lots.some((l) => l.q < 0 || l.p < 0) || fee < 0 || current < 0) {
      return { avgCost: `⚠️ ${T('errNegative', 'Values cannot be negative')}`, totalShares: '—', totalCost: '—', currentValue: '—', plTotal: '—', plPct: '—' }
    }
    // 股数为 0 的行跳过(未使用);每笔有效买入计一次手续费
    const active = lots.filter((l) => l.q > 0)
    if (active.length === 0) {
      return { avgCost: `⚠️ ${T('errEmpty', 'Enter at least one lot (shares > 0)')}`, totalShares: '—', totalCost: '—', currentValue: '—', plTotal: '—', plPct: '—' }
    }
    // 有股数但价格为 0 的批次不合法:$0 买入会静默拉低平均成本(第 4 笔价格默认 0,
    // 只填股数忘填价就会触发),必须显式报错而不是算出一个偏低的"平均成本"
    if (active.some((l) => l.p <= 0)) {
      return { avgCost: `⚠️ ${T('errLotPrice', 'Lots with shares need a price above 0')}`, totalShares: '—', totalCost: '—', currentValue: '—', plTotal: '—', plPct: '—' }
    }
    const totalShares = active.reduce((s, l) => s + l.q, 0)
    const totalCost = active.reduce((s, l) => s + l.q * l.p, 0) + fee * active.length
    const avg = totalCost / totalShares
    const value = totalShares * current
    const pl = value - totalCost
    return {
      avgCost: fmtUSD(avg),
      totalShares: fmtNum(totalShares, 0),
      totalCost: fmtUSD(totalCost),
      currentValue: fmtUSD(value),
      plTotal: `${pl >= 0 ? '+' : '−'}${fmtUSD(Math.abs(pl))}`,
      plPct: `${pl >= 0 ? '+' : '−'}${fmtNum(Math.abs(pl / totalCost) * 100, 2)}%`,
    }
  },
  presets: [
    { label: 'Averaging down', values: { q1: '100', p1: '48', q2: '100', p2: '38', q3: '50', p3: '30', q4: '0', p4: '0', fee: '0', current: '36' } },
    { label: 'Scaling in (up)', values: { q1: '50', p1: '30', q2: '100', p2: '38', q3: '100', p3: '48', q4: '0', p4: '0', fee: '0', current: '52' } },
    { label: 'Single lot', values: { q1: '200', p1: '45', q2: '0', p2: '0', q3: '0', p3: '0', q4: '0', p4: '0', fee: '0', current: '51' } },
  ],
  chart: { kind: 'compare', title: 'Cost basis vs current value' },
  compare: (v) => {
    const lots = [0, 1, 2, 3].map((i) => ({ q: toNumStrict(v[`q${i + 1}`]), p: toNumStrict(v[`p${i + 1}`]) }))
    const fee = toNumStrict(v.fee)
    const current = toNumStrict(v.current)
    if (lots.some((l) => Number.isNaN(l.q) || Number.isNaN(l.p) || l.q < 0 || l.p < 0) || Number.isNaN(fee) || Number.isNaN(current) || fee < 0 || current < 0) return null
    const active = lots.filter((l) => l.q > 0)
    if (active.length === 0) return null
    const totalShares = active.reduce((s, l) => s + l.q, 0)
    const totalCost = active.reduce((s, l) => s + l.q * l.p, 0) + fee * active.length
    return {
      rows: [
        { label: 'Your cost basis', segments: [{ label: 'Cost incl. fees', value: totalCost, color: 'var(--chart-coral)' }] },
        { label: 'Current value', segments: [{ label: 'Market value', value: totalShares * current, color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  note: '🧮 Commissions are folded into cost basis, which is what brokers report for tax purposes. Averaging down lowers your break-even but concentrates risk in one thesis — you are doubling down, not diversifying. Watch the wash-sale rule if you sold for a loss within 30 days.',
})
