'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNumStrict } from '@/lib/format'
import { TreasuryBillCalculatorL10n } from '@/lib/i18n/tools-l10n/treasury-bill-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'treasury-bill-calculator': TreasuryBillCalculatorL10n })

// ───────────────────────────────────────────
// T-Bill Calculator(短期国债折价)
// ───────────────────────────────────────────
export const TreasuryBillCalculatorClient = makeCalculatorClient({
  slug: 'treasury-bill-calculator',
  l10n: TreasuryBillCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'face', label: 'Face value at maturity', suffix: '$', default: '1000', slider: { min: 100, max: 100000, step: 100 } },
    { key: 'rate', label: 'Discount rate (annual)', suffix: '%', default: '4.25', slider: { min: 0, max: 15, step: 0.05 } },
    { key: 'days', label: 'Days to maturity', default: '91', slider: { min: 7, max: 364, step: 7 } },
  ],
  outputs: [
    { key: 'price', label: 'Purchase price', highlight: true },
    { key: 'interest', label: 'Discount interest earned' },
    { key: 'per100', label: 'Price per $100 face' },
    { key: 'invYield', label: 'Investment yield (365-day)' },
    { key: 'discYield', label: 'Bank discount yield (360-day)' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('treasury-bill-calculator', locale, key, fb)
    const face = toNumStrict(v.face)
    const rate = toNumStrict(v.rate)
    const days = Math.round(toNumStrict(v.days))
    if ([face, rate, days].some((n) => Number.isNaN(n)) || face <= 0 || rate < 0 || days < 1 || days > 730) {
      return { price: `⚠️ ${T('errInvalid', 'Enter a positive face value and a term of up to two years')}`, interest: '—', per100: '—', invYield: '—', discYield: '—' }
    }
    // 银行贴现口径:price = face × (1 − rate × days/360)
    const frac = (rate / 100) * (days / 360)
    if (frac >= 1) {
      return { price: `⚠️ ${T('errDeep', 'Discount rate × term exceeds the face value')}`, interest: '—', per100: '—', invYield: '—', discYield: '—' }
    }
    const price = face * (1 - frac)
    const interest = face - price
    // 投资收益率(365 口径):以买入价为本金的实际年化
    const invYield = (interest / price) * (365 / days) * 100
    return {
      price: fmtUSD(price),
      interest: fmtUSD(interest),
      per100: fmtUSD(100 * (1 - frac), 3),
      invYield: `${fmtNum(invYield, 3)}%`,
      discYield: `${fmtNum(rate, 3)}%`,
    }
  },
  presets: [
    { label: '4-week bill', values: { face: '1000', rate: '4.1', days: '28' } },
    { label: '13-week bill', values: { face: '1000', rate: '4.25', days: '91' } },
    { label: '26-week bill', values: { face: '5000', rate: '4.4', days: '182' } },
    { label: '52-week bill', values: { face: '10000', rate: '4.35', days: '364' } },
  ],
  chart: {
    title: 'Where the face value goes',
    slices: [
      { valueKey: 'price', label: 'Purchase price', color: 'var(--chart-coral)' },
      { valueKey: 'interest', label: 'Discount interest', color: 'var(--chart-teal)' },
    ],
    centerLabel: 'Face value',
  },
  note: '🏦 T-bills pay no coupons — you buy at a discount and receive face value at maturity. The rate quoted at auction is the bank discount yield (360-day year, on face value); the investment yield (365-day, on what you actually paid) is the honest comparable to other yields, and is always slightly higher. Default and presets track recent auction high discount rates (13-week 4.255% on Dec 7, 2026, TreasuryDirect; checked 2026-12).',
})
