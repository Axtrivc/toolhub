'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNumStrict } from '@/lib/format'
import { BondYieldCalculatorL10n } from '@/lib/i18n/tools-l10n/bond-yield-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'bond-yield-calculator': BondYieldCalculatorL10n })

// ───────────────────────────────────────────
// Bond Yield Calculator(当前收益率 + YTM 近似)
// ───────────────────────────────────────────
export const BondYieldCalculatorClient = makeCalculatorClient({
  slug: 'bond-yield-calculator',
  l10n: BondYieldCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'face', label: 'Face (par) value', suffix: '$', default: '1000', slider: { min: 100, max: 10000, step: 100 } },
    { key: 'coupon', label: 'Annual coupon rate', suffix: '%', default: '5', slider: { min: 0, max: 15, step: 0.1 } },
    { key: 'price', label: 'Market price (clean)', suffix: '$', default: '950', slider: { min: 100, max: 5000, step: 10 } },
    { key: 'years', label: 'Years to maturity', default: '8', slider: { min: 1, max: 30, step: 1 } },
  ],
  outputs: [
    { key: 'currentYield', label: 'Current yield', highlight: true },
    { key: 'ytm', label: 'YTM (approximate)' },
    { key: 'annualCoupon', label: 'Coupon income per year' },
    { key: 'totalCoupons', label: 'Total coupons to maturity' },
    { key: 'capitalGain', label: 'Gain/loss at maturity' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('bond-yield-calculator', locale, key, fb)
    const face = toNumStrict(v.face)
    const coupon = toNumStrict(v.coupon)
    const price = toNumStrict(v.price)
    const years = Math.round(toNumStrict(v.years))
    if ([face, coupon, price, years].some((n) => Number.isNaN(n)) || face <= 0 || coupon < 0 || price <= 0 || years < 1 || years > 50) {
      return { currentYield: `⚠️ ${T('errInvalid', 'Enter positive face value and price, 1-50 years')}`, ytm: '—', annualCoupon: '—', totalCoupons: '—', capitalGain: '—' }
    }
    const annualCoupon = face * (coupon / 100)
    const currentYield = (annualCoupon / price) * 100
    // YTM 近似(教科书公式):[C + (F−P)/n] ÷ [(F+P)/2]
    const ytm = ((annualCoupon + (face - price) / years) / ((face + price) / 2)) * 100
    const gain = face - price
    return {
      currentYield: `${fmtNum(currentYield, 3)}%`,
      ytm: `${fmtNum(ytm, 3)}%`,
      annualCoupon: fmtUSD(annualCoupon),
      totalCoupons: fmtUSD(annualCoupon * years),
      capitalGain: `${gain >= 0 ? '+' : '−'}${fmtUSD(Math.abs(gain))}`,
    }
  },
  presets: [
    { label: 'Discount bond', values: { face: '1000', coupon: '5', price: '950', years: '8' } },
    { label: 'Premium bond', values: { face: '1000', coupon: '4', price: '1080', years: '10' } },
    { label: 'Par bond', values: { face: '1000', coupon: '6', price: '1000', years: '5' } },
  ],
  chart: { kind: 'compare', title: 'You pay vs you receive by maturity' },
  compare: (v) => {
    const face = toNumStrict(v.face)
    const coupon = toNumStrict(v.coupon)
    const price = toNumStrict(v.price)
    const years = Math.round(toNumStrict(v.years))
    if ([face, coupon, price, years].some((n) => Number.isNaN(n)) || face <= 0 || coupon < 0 || price <= 0 || years < 1 || years > 50) return null
    const annualCoupon = face * (coupon / 100)
    return {
      rows: [
        { label: 'You pay today', segments: [{ label: 'Market price', value: price, color: 'var(--chart-ink)' }] },
        { label: 'You receive by maturity', segments: [
          { label: 'Coupons', value: annualCoupon * years, color: 'var(--chart-amber)' },
          { label: 'Face value', value: face, color: 'var(--chart-teal)' },
        ] },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  note: '📉 Current yield = coupon ÷ price and ignores what happens at maturity. YTM here is the classic approximation formula — it blends the coupon with the pull-to-par gain/loss, assumes annual coupons, and lands within a few basis points of the exact IRR for usual price ranges.',
})
