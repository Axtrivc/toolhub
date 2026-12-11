'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { PayPalFeeCalculatorL10n } from '@/lib/i18n/tools-l10n/paypal-fee-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'paypal-fee-calculator': PayPalFeeCalculatorL10n })

// ───────────────────────────────────────────
// PayPal Fee Calculator(正算/反算)
// 正算:买实付 X → 扣 3.49% + $0.49 后净额;
// 反算:想净 X → 应收 (X + fixed) / (1 − pct)。
// ───────────────────────────────────────────
export const PayPalFeeCalculatorClient = makeCalculatorClient({
  slug: 'paypal-fee-calculator',
  l10n: PayPalFeeCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'mode', label: 'Mode', default: 'forward', options: [
      { label: 'Buyer pays → net', value: 'forward' },
      { label: 'I want net → price', value: 'reverse' },
    ]},
    { key: 'amount', label: 'Amount', suffix: '$', default: '100', slider: { min: 1, max: 2000, step: 1 } },
    { key: 'feePct', label: 'Percentage fee', suffix: '%', default: '3.49', slider: { min: 0.5, max: 6, step: 0.01 } },
    { key: 'fixedFee', label: 'Fixed fee', suffix: '$', default: '0.49', slider: { min: 0, max: 1, step: 0.01 } },
  ],
  outputs: [
    { key: 'toCharge', label: 'Charge the customer' },
    { key: 'feeTotal', label: 'PayPal fee' },
    { key: 'net', label: 'You receive', highlight: true },
    { key: 'effective', label: 'Effective rate' },
  ],
  compute: (v, locale) => {
    const amt = toNumStrict(v.amount)
    const p = toNum(v.feePct)
    const f = toNum(v.fixedFee)
    if (isNaN(amt) || amt <= 0) {
      return { toCharge: '—', feeTotal: '—', net: `⚠️ ${tui('paypal-fee-calculator', locale, 'errAmount', 'Enter a valid amount')}`, effective: '—' }
    }
    if (p < 0 || p >= 100 || f < 0 || isNaN(p) || isNaN(f)) {
      return { toCharge: '—', feeTotal: '—', net: `⚠️ ${tui('paypal-fee-calculator', locale, 'errRate', 'Fee rate must be 0-100% and fixed fee non-negative')}`, effective: '—' }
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
    { label: 'Standard online (3.49% + $0.49)', values: { mode: 'forward', feePct: '3.49', fixedFee: '0.49' } },
    { label: 'International sale (+1.5%)', values: { mode: 'forward', feePct: '4.99', fixedFee: '0.49' } },
    { label: 'Charity rate (1.99% + $0.49)', values: { mode: 'forward', feePct: '1.99', fixedFee: '0.49' } },
  ],
  chart: { kind: 'series', title: 'Fee vs net as the sale grows' },
  series: (v) => {
    const p = toNum(v.feePct)
    const f = toNum(v.fixedFee)
    if (!(p >= 0) || p >= 100 || !(f >= 0)) return null
    // $10 起步:固定费稀释曲线的戏剧点($10 → ~8.4% 实际费率)在低票段,
    // 与 note / 长文引用的口径一致。
    // 取 7 个采样点而非 8:LineAreaChart 移动端抽稀(labelEvery=ceil(n/4))
    // 会在末尾追加最后一个下标 —— n=8 时 $1,000/$2,000 两刻度相邻叠印成
    // "$1,$2,000"(实测 375px);n=7 时末位下标 6 恰为抽稀格点,不再追加。
    // fee/net 对金额均为线性,去掉 $1,000 采样点不影响曲线形状。
    const marks = [10, 25, 50, 100, 250, 500, 2000]
    return {
      xLabels: marks.map((m) => `$${m.toLocaleString('en-US')}`),
      lines: [
        { key: 'fee', label: 'PayPal fee', color: 'var(--chart-ink)', points: marks.map((m) => m * (p / 100) + f) },
        { key: 'net', label: 'You receive', color: 'var(--chart-teal)', points: marks.map((m) => m - (m * (p / 100) + f)), area: true },
      ],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
  note: '💳 US commercial rate: 3.49% + $0.49. Cross-border buyers add +1.50%, and currency conversion adds a ~3-4% spread on top — often the biggest hidden cost. Friends & Family has no fee but offers no seller protection. Rates checked 2026-12 against PayPal\'s US merchant fee page (last updated Nov 4, 2026).',
})
