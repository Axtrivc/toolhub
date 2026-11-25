'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNumStrict } from '@/lib/format'
import { CryptoProfitCalculatorL10n } from '@/lib/i18n/tools-l10n/crypto-profit-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'crypto-profit-calculator': CryptoProfitCalculatorL10n })

// ───────────────────────────────────────────
// Crypto Profit Calculator(净利润 / ROI / 目标价)
// ───────────────────────────────────────────
export const CryptoProfitCalculatorClient = makeCalculatorClient({
  slug: 'crypto-profit-calculator',
  l10n: CryptoProfitCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'qty', label: 'Coins bought', default: '0.5', slider: { min: 0.001, max: 10, step: 0.001 } },
    { key: 'buy', label: 'Buy price', suffix: '$', default: '40000', slider: { min: 100, max: 150000, step: 100 } },
    { key: 'sell', label: 'Sell price', suffix: '$', default: '52000', slider: { min: 100, max: 200000, step: 100 } },
    { key: 'feePct', label: 'Exchange fee per trade', suffix: '%', default: '0.1', slider: { min: 0, max: 1, step: 0.01 } },
    { key: 'targetProfit', label: 'Desired net profit', suffix: '$', default: '1000', slider: { min: 0, max: 50000, step: 100 } },
  ],
  outputs: [
    { key: 'netProfit', label: 'Net profit after fees', highlight: true },
    { key: 'roiPct', label: 'ROI' },
    { key: 'totalFees', label: 'Total fees paid' },
    { key: 'exitValue', label: 'Gross exit value' },
    { key: 'priceForTarget', label: 'Sell price needed for target' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('crypto-profit-calculator', locale, key, fb)
    const qty = toNumStrict(v.qty)
    const buy = toNumStrict(v.buy)
    const sell = toNumStrict(v.sell)
    const feePct = toNumStrict(v.feePct)
    const target = toNumStrict(v.targetProfit)
    if ([qty, buy, sell, feePct, target].some((n) => Number.isNaN(n)) || qty <= 0 || buy <= 0 || sell < 0 || feePct < 0 || feePct > 10 || target < 0) {
      return { netProfit: `⚠️ ${T('errInvalid', 'Enter positive amount and buy price, fee under 10%')}`, roiPct: '—', totalFees: '—', exitValue: '—', priceForTarget: '—' }
    }
    const f = feePct / 100
    const invest = qty * buy
    const entryFee = invest * f
    const grossExit = qty * sell
    const exitFee = grossExit * f
    const net = grossExit - invest - entryFee - exitFee
    // 反推目标卖价:qty·S·(1−f) − invest·(1+f) = target
    const needPrice = (target + invest * (1 + f)) / (qty * (1 - f))
    return {
      netProfit: `${net >= 0 ? '+' : '−'}${fmtUSD(Math.abs(net))}`,
      roiPct: `${net >= 0 ? '+' : '−'}${fmtNum(Math.abs((net / invest) * 100), 2)}%`,
      totalFees: fmtUSD(entryFee + exitFee),
      exitValue: fmtUSD(grossExit),
      priceForTarget: fmtUSD(needPrice),
    }
  },
  presets: [
    { label: 'BTC swing', values: { qty: '0.5', buy: '40000', sell: '52000', feePct: '0.1', targetProfit: '1000' } },
    { label: 'Altcoin swing', values: { qty: '10', buy: '150', sell: '220', feePct: '0.15', targetProfit: '500' } },
    { label: 'Long-term hold', values: { qty: '2', buy: '25000', sell: '60000', feePct: '0.2', targetProfit: '50000' } },
  ],
  chart: { kind: 'compare', title: 'What goes in vs what comes out' },
  compare: (v) => {
    const qty = toNumStrict(v.qty)
    const buy = toNumStrict(v.buy)
    const sell = toNumStrict(v.sell)
    const feePct = toNumStrict(v.feePct)
    if ([qty, buy, sell, feePct].some((n) => Number.isNaN(n)) || qty <= 0 || buy <= 0 || sell < 0 || feePct < 0 || feePct > 10) return null
    const f = feePct / 100
    const invest = qty * buy
    const inWithFee = invest * (1 + f)
    const outNet = qty * sell * (1 - f)
    return {
      rows: [
        { label: 'Cash in (buy + fee)', segments: [{ label: 'Cost', value: inWithFee, color: 'var(--chart-ink)' }] },
        { label: 'Cash out (sell − fee)', segments: [{ label: 'Proceeds', value: outNet, color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  note: '⚖️ The fee applies to both the buy and the sell leg (most exchanges charge taker/maker % on each side). "Sell price needed" back-solves the exit price that hits your profit target after both fees — handy for setting a limit order.',
})
