'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { EtsyFeeCalculatorL10n } from '@/lib/i18n/tools-l10n/etsy-fee-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'etsy-fee-calculator': EtsyFeeCalculatorL10n })

// ───────────────────────────────────────────
// Etsy Fee Calculator(每单合计费率与净收入)
// T = (price + shipping) × qty;
// listing $0.20/件 + 交易 6.5%·T + 支付处理 pct·T + fixed + Offsite Ads r·T。
// ───────────────────────────────────────────
export const EtsyFeeCalculatorClient = makeCalculatorClient({
  slug: 'etsy-fee-calculator',
  l10n: EtsyFeeCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'price', label: 'Item price', suffix: '$', default: '25', slider: { min: 1, max: 250, step: 0.5 } },
    { key: 'shipping', label: 'Shipping charged to buyer', suffix: '$', default: '4', slider: { min: 0, max: 50, step: 0.5 } },
    { key: 'quantity', label: 'Quantity per order', default: '1', slider: { min: 1, max: 20, step: 1 } },
    { key: 'ordersMonth', label: 'Orders per month', default: '10', slider: { min: 1, max: 500, step: 1 } },
    { key: 'procPct', label: 'Payment processing rate', suffix: '%', default: '3', slider: { min: 0, max: 6, step: 0.1 } },
    { key: 'procFixed', label: 'Processing fixed fee', suffix: '$', default: '0.25', slider: { min: 0, max: 1, step: 0.05 } },
    { key: 'offsiteAds', label: 'Offsite Ads fee (15% if 12-mo sales under $10k, then 12%)', default: '15', options: [
      { label: 'None', value: '0' },
      { label: '15%', value: '15' },
      { label: '12%', value: '12' },
    ]},
  ],
  outputs: [
    { key: 'orderTotal', label: 'Order total (price + shipping)' },
    { key: 'listingFee', label: 'Listing fees ($0.20 × qty)' },
    { key: 'transactionFee', label: 'Transaction fee (6.5%)' },
    { key: 'processingFee', label: 'Payment processing' },
    { key: 'offsiteFee', label: 'Offsite Ads fee' },
    { key: 'totalFees', label: 'Total fees per order' },
    { key: 'netPayout', label: 'Net payout per order', highlight: true },
    { key: 'effectiveRate', label: 'Effective fee rate' },
    { key: 'monthlyFees', label: 'Fees per month' },
  ],
  compute: (v, locale) => {
    const price = toNumStrict(v.price)
    const ship = toNum(v.shipping)
    const qty = Math.max(1, Math.round(toNum(v.quantity)))
    const orders = Math.max(1, Math.round(toNum(v.ordersMonth)))
    const pp = toNum(v.procPct)
    const pf = toNum(v.procFixed)
    const ads = toNum(v.offsiteAds)
    if (isNaN(price) || price <= 0) {
      return { orderTotal: '—', listingFee: '—', transactionFee: '—', processingFee: '—', offsiteFee: '—', totalFees: '—', netPayout: `⚠️ ${tui('etsy-fee-calculator', locale, 'errPrice', 'Enter a valid item price')}`, effectiveRate: '—', monthlyFees: '—' }
    }
    if (ship < 0 || pp < 0 || pp >= 100 || pf < 0 || ads < 0 || isNaN(ship) || isNaN(pp) || isNaN(pf)) {
      return { orderTotal: '—', listingFee: '—', transactionFee: '—', processingFee: '—', offsiteFee: '—', totalFees: '—', netPayout: `⚠️ ${tui('etsy-fee-calculator', locale, 'errFees', 'Fee values must be non-negative, processing rate under 100%')}`, effectiveRate: '—', monthlyFees: '—' }
    }
    const T = (price + ship) * qty
    const listing = 0.2 * qty
    const tx = T * 0.065
    const proc = T * (pp / 100) + pf
    // 官方:单笔归因订单的 Offsite Ads 费用封顶 $100(etsy.com/legal/fees,2026-12 核对)
    const off = Math.min(T * (ads / 100), 100)
    const fees = listing + tx + proc + off
    return {
      orderTotal: fmtUSD(T),
      listingFee: fmtUSD(listing),
      transactionFee: fmtUSD(tx),
      processingFee: fmtUSD(proc),
      offsiteFee: fmtUSD(off),
      totalFees: fmtUSD(fees),
      netPayout: fmtUSD(T - fees),
      effectiveRate: `${fmtNum((fees / T) * 100, 2)}%`,
      monthlyFees: fmtUSD(fees * orders),
    }
  },
  presets: [
    { label: 'Digital download (no shipping)', values: { price: '12', shipping: '0', quantity: '1', offsiteAds: '15' } },
    { label: 'Handmade + shipping', values: { price: '35', shipping: '5.5', quantity: '1', offsiteAds: '0' } },
    { label: 'Volume seller (12% ads)', values: { price: '25', shipping: '4', quantity: '2', offsiteAds: '12', ordersMonth: '60' } },
  ],
  chart: {
    title: 'Fee breakdown per order',
    slices: [
      { valueKey: 'listingFee', label: 'Listing fees', color: 'var(--chart-amber)' },
      { valueKey: 'transactionFee', label: 'Transaction fee', color: 'var(--chart-ink)' },
      { valueKey: 'processingFee', label: 'Payment processing', color: 'var(--chart-rust)' },
      { valueKey: 'offsiteFee', label: 'Offsite Ads', color: 'var(--chart-tan)' },
    ],
    centerLabel: 'Total fees',
  },
  note: '🧾 Etsy also charges $0.20 to (re)list each item, a 6.5% transaction fee on price + shipping, and payment processing that varies by seller country (US: 3% + $0.25). Offsite Ads becomes mandatory at 12% once you pass $10k in 12-month sales, and is capped at $100 per order. Rates checked 2026-12 against etsy.com/legal/fees and the Etsy Payments policy.',
})
