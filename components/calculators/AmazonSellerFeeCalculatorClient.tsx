'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { AmazonSellerFeeCalculatorL10n } from '@/lib/i18n/tools-l10n/amazon-seller-fee-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'amazon-seller-fee-calculator': AmazonSellerFeeCalculatorL10n })

/**
 * 按类目计算佣金(官方 sell.amazon.com/pricing 与 Seller Central 费用表,2026-12 核对):
 *  - '17' Clothing & Accessories:按总售价整单分档(cliff)—— ≤$15 收 5%,$15-20 收 10%,>$20 收 17%
 *  - '20' Jewelry:按区间分段(portion)—— $250 以内部分 20%,超出部分 5%
 *  - 其余选项为单一费率(15% / 8% / 45%)
 * 选项 value 保持 '17' / '20' 不变,兼容旧的 URL 分享链接。
 */
function referralFeeFor(cat: number, price: number): number {
  if (cat === 17) {
    const pct = price <= 15 ? 5 : price <= 20 ? 10 : 17
    return price * (pct / 100)
  }
  if (cat === 20) {
    return Math.min(price, 250) * 0.2 + Math.max(0, price - 250) * 0.05
  }
  return price * (cat / 100)
}

// ───────────────────────────────────────────
// Amazon Seller Fee Calculator(佣金 + FBA → 净利与利润率)
// profit = price − referral − FBA − COGS − prep;ROI 以落地成本为分母。
// ───────────────────────────────────────────
export const AmazonSellerFeeCalculatorClient = makeCalculatorClient({
  slug: 'amazon-seller-fee-calculator',
  l10n: AmazonSellerFeeCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'price', label: 'Sale price', suffix: '$', default: '25', slider: { min: 1, max: 500, step: 0.5 } },
    { key: 'cogs', label: 'Cost of goods (per unit)', suffix: '$', default: '8', slider: { min: 0, max: 300, step: 0.5 } },
    { key: 'otherCost', label: 'Prep, inbound & packaging', suffix: '$', default: '2', slider: { min: 0, max: 100, step: 0.25 } },
    { key: 'referral', label: 'Referral fee category', default: '15', options: [
      { label: 'Most categories (15%)', value: '15' },
      { label: 'Consumer electronics (8%)', value: '8' },
      { label: 'Clothing & accessories (5% ≤$15, 10% ≤$20, 17% above)', value: '17' },
      { label: 'Jewelry (20% up to $250, 5% above)', value: '20' },
      { label: 'Amazon device accessories (45%)', value: '45' },
    ]},
    { key: 'fbaFee', label: 'FBA fulfillment fee', suffix: '$', default: '5.00', slider: { min: 1.5, max: 15, step: 0.05 } },
  ],
  outputs: [
    { key: 'referralFee', label: 'Referral fee' },
    { key: 'fbaFeeOut', label: 'FBA fulfillment fee' },
    { key: 'totalFees', label: 'Amazon fees total' },
    { key: 'landedCost', label: 'Landed cost (goods + prep)' },
    { key: 'netProfit', label: 'Net profit per unit', highlight: true },
    { key: 'margin', label: 'Profit margin' },
    { key: 'roi', label: 'ROI on cost' },
  ],
  compute: (v, locale) => {
    const price = toNumStrict(v.price)
    const cogs = toNum(v.cogs)
    const other = toNum(v.otherCost)
    const ref = toNum(v.referral)
    const fba = toNum(v.fbaFee)
    if (isNaN(price) || price <= 0) {
      return { referralFee: '—', fbaFeeOut: '—', totalFees: '—', landedCost: '—', netProfit: `⚠️ ${tui('amazon-seller-fee-calculator', locale, 'errPrice', 'Enter a valid sale price')}`, margin: '—', roi: '—' }
    }
    if (cogs < 0 || other < 0 || ref < 0 || ref >= 100 || fba < 0 || isNaN(cogs) || isNaN(ref) || isNaN(fba)) {
      return { referralFee: '—', fbaFeeOut: '—', totalFees: '—', landedCost: '—', netProfit: `⚠️ ${tui('amazon-seller-fee-calculator', locale, 'errCosts', 'Costs must be non-negative and referral rate under 100%')}`, margin: '—', roi: '—' }
    }
    const referralFee = referralFeeFor(ref, price)
    const fees = referralFee + fba
    const landed = cogs + other
    const profit = price - fees - landed
    return {
      referralFee: fmtUSD(referralFee),
      fbaFeeOut: fmtUSD(fba),
      totalFees: fmtUSD(fees),
      landedCost: fmtUSD(landed),
      netProfit: fmtUSD(profit),
      margin: `${fmtNum((profit / price) * 100, 1)}%`,
      roi: landed > 0 ? `${fmtNum((profit / landed) * 100, 1)}%` : '—',
    }
  },
  presets: [
    { label: '$25 private-label gadget', values: { price: '25', cogs: '8', otherCost: '2', referral: '15', fbaFee: '5.00' } },
    // 配件 ≠ 消费电子:Electronics Accessories 类目 ≤$100 部分佣金 15%
    // (官方 sell.amazon.com/pricing,2026-10 核对),低价配件按 8% 展示会高估利润;
    // 本预设演示的是 Consumer Electronics 基础类目的 flat 8%
    { label: '$60 consumer electronics (8%)', values: { price: '60', cogs: '18', otherCost: '2.5', referral: '8', fbaFee: '5.60' } },
    { label: '$35 apparel (17%)', values: { price: '35', cogs: '9', otherCost: '2', referral: '17', fbaFee: '4.70' } },
  ],
  chart: { kind: 'compare', title: 'Where the sale price goes' },
  compare: (v) => {
    const price = toNum(v.price)
    const cogs = toNum(v.cogs)
    const other = toNum(v.otherCost)
    const ref = toNum(v.referral)
    const fba = toNum(v.fbaFee)
    if (!(price > 0) || cogs < 0 || other < 0 || !(ref >= 0) || ref >= 100 || !(fba >= 0)) return null
    const referralFee = referralFeeFor(ref, price)
    const landed = cogs + other
    const profit = price - referralFee - fba - landed
    if (profit >= 0) {
      return {
        rows: [
          { label: 'Sale price', segments: [
            { label: 'Your profit', value: profit, color: 'var(--chart-teal)' },
            { label: 'Referral fee', value: referralFee, color: 'var(--chart-ink)' },
            { label: 'FBA fee', value: fba, color: 'var(--chart-amber)' },
            { label: 'Goods + prep', value: landed, color: 'var(--chart-muted)' },
          ] },
        ],
        formatTotal: (n) => fmtUSD(n),
      }
    }
    // 亏损场景(费用+成本 > 售价):各费用段按真实美元值依次装进"售价"条,
    // 装不下的直接截断 —— 条形总值恒等于售价,不再膨胀为 售价+|亏损|
    // (旧实现 profit 段 Math.max(0,…) 清零后其余段原值保留,$10 售价能画出
    // $29.50 的条)。亏损本身由结果卡的负值净利明示,图只表达售价被吞到哪。
    let budget = price
    const capped = [
      { label: 'Referral fee', value: referralFee, color: 'var(--chart-ink)' },
      { label: 'FBA fee', value: fba, color: 'var(--chart-amber)' },
      { label: 'Goods + prep', value: landed, color: 'var(--chart-muted)' },
    ].map((s) => {
      const value = Math.min(s.value, budget)
      budget -= value
      return { ...s, value }
    })
    return {
      rows: [{ label: 'Sale price', segments: capped }],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '📦 FBA fulfillment runs roughly $2-$7 per unit for standard-size tiers as of 2026 — look up your exact size tier in Seller Central. Storage fees, ad spend, and the $0.30-per-item referral minimum (it matters on sub-$2 items) are not included. Referral rates checked 2026-12 against Amazon\'s US fee schedule; clothing is tiered by total price and jewelry drops to 5% above $250.',
})
