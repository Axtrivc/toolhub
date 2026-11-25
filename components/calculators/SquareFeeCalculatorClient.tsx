'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { SquareFeeCalculatorL10n } from '@/lib/i18n/tools-l10n/square-fee-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'square-fee-calculator': SquareFeeCalculatorL10n })

// ───────────────────────────────────────────
// Square Fee Calculator(2.6% + 15¢ 正算/反算)
// 与 paypal-fee-calculator 同构,但 Square 费率档与"小票额有效费率"视角不同。
// 2026 费率(squareup.com/help/us/en/article/5068,2026-10 核对):
// 到店 2.6%+15¢(2026 初由 10¢ 上调);在线/发票免费档 3.3%+30¢,
// Plus/Premium 2.9%+30¢;键入 3.5%+15¢ 不变。
// ───────────────────────────────────────────
export const SquareFeeCalculatorClient = makeCalculatorClient({
  slug: 'square-fee-calculator',
  l10n: SquareFeeCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'mode', label: 'Mode', default: 'forward', options: [
      { label: 'Buyer pays → net', value: 'forward' },
      { label: 'I want net → price', value: 'reverse' },
    ]},
    { key: 'amount', label: 'Amount', suffix: '$', default: '100', slider: { min: 1, max: 2000, step: 1 } },
    { key: 'pct', label: 'Percentage rate', suffix: '%', default: '2.6', slider: { min: 0.5, max: 5, step: 0.01 } },
    { key: 'fixed', label: 'Fixed fee', suffix: '$', default: '0.15', slider: { min: 0, max: 0.5, step: 0.01 } },
  ],
  outputs: [
    { key: 'toCharge', label: 'Charge the customer' },
    { key: 'feeTotal', label: 'Square fee' },
    { key: 'net', label: 'You receive', highlight: true },
    { key: 'effective', label: 'Effective rate' },
  ],
  compute: (v, locale) => {
    const amt = toNumStrict(v.amount)
    const p = toNum(v.pct)
    const f = toNum(v.fixed)
    if (isNaN(amt) || amt <= 0) {
      return { toCharge: '—', feeTotal: '—', net: `⚠️ ${tui('square-fee-calculator', locale, 'errAmount', 'Enter a valid amount')}`, effective: '—' }
    }
    if (p < 0 || p >= 100 || f < 0 || isNaN(p) || isNaN(f)) {
      return { toCharge: '—', feeTotal: '—', net: `⚠️ ${tui('square-fee-calculator', locale, 'errRate', 'Rate must be 0-100% and fixed fee non-negative')}`, effective: '—' }
    }
    const gross = v.mode === 'reverse' ? (amt + f) / (1 - p / 100) : amt
    const fee = gross * (p / 100) + f
    return {
      toCharge: fmtUSD(gross),
      feeTotal: fmtUSD(fee),
      net: fmtUSD(gross - fee),
      effective: `${fmtNum((fee / gross) * 100, 2)}%`,
    }
  },
  presets: [
    { label: 'In-person tap/dip (2.6% + 15¢)', values: { mode: 'forward', pct: '2.6', fixed: '0.15' } },
    { label: 'Online checkout (3.3% + 30¢)', values: { mode: 'forward', pct: '3.3', fixed: '0.30' } },
    { label: 'Keyed-in (3.5% + 15¢)', values: { mode: 'forward', pct: '3.5', fixed: '0.15' } },
    { label: 'Online — Plus plan (2.9% + 30¢)', values: { mode: 'forward', pct: '2.9', fixed: '0.30' } },
  ],
  chart: { kind: 'series', title: 'Effective rate by ticket size' },
  series: (v) => {
    const p = toNum(v.pct)
    const f = toNum(v.fixed)
    // p=0(纯固定费)与 paypal 工具同口径:仍出图(有效费率 = f/t 曲线),
    // 仅拦 p<0 / p≥100 / f<0 —— compute 也接受 p=0,图表不应比结果卡更严
    if (!(p >= 0) || p >= 100 || !(f >= 0)) return null
    const tickets = [5, 10, 20, 50, 100, 250, 500]
    return {
      xLabels: tickets.map((t) => `$${t}`),
      lines: [
        { key: 'eff', label: 'Effective rate', color: 'var(--chart-coral)', points: tickets.map((t) => (p + (f / t) * 100)), area: true },
      ],
      formatY: (n) => `${fmtNum(n, 1)}%`,
    }
  },
  note: '📲 Square US rates since early 2026: 2.6% + 15¢ tapped/dipped/QR in person (up from 10¢), 3.3% + 30¢ online checkout & invoices on the free plan (2.9% + 30¢ on Plus/Premium), 3.5% + 15¢ keyed-in. The fixed cents dominate small tickets — a $5 tap costs 5.6% effective. No monthly fee on the free plan.',
})
