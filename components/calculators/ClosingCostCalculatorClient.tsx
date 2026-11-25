'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum, toNumStrict } from '@/lib/format'
import { ClosingCostCalculatorL10n } from '@/lib/i18n/tools-l10n/closing-cost-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'closing-cost-calculator': ClosingCostCalculatorL10n })

// ───────────────────────────────────────────
// Closing Cost Calculator(过户费用)
// ───────────────────────────────────────────
export const ClosingCostCalculatorClient = makeCalculatorClient({
  slug: 'closing-cost-calculator',
  l10n: ClosingCostCalculatorL10n,
  inputs: [
    { key: 'price', label: 'Home price', suffix: '$', default: '400000', slider: { min: 50000, max: 2000000, step: 5000 } },
    { key: 'downPct', label: 'Down payment', suffix: '%', default: '20', slider: { min: 0, max: 50, step: 1 } },
    { key: 'origPct', label: 'Origination & points', suffix: '% of loan', default: '0.5', slider: { min: 0, max: 3, step: 0.1 } },
    { key: 'titleEscrowPct', label: 'Title, escrow & settlement', suffix: '% of price', default: '1.0', slider: { min: 0, max: 3, step: 0.05 } },
    { key: 'fixedFees', label: 'Appraisal & fixed fees', suffix: '$', default: '1100', slider: { min: 0, max: 5000, step: 50 } },
    { key: 'taxRate', label: 'Property tax rate', suffix: '%/yr', default: '1.1', slider: { min: 0, max: 3.5, step: 0.05 } },
    { key: 'taxMonths', label: 'Tax months escrowed', suffix: 'mo', default: '4', slider: { min: 0, max: 12, step: 1 } },
    { key: 'insYear', label: 'First-year insurance', suffix: '$', default: '1800', slider: { min: 0, max: 8000, step: 100 } },
    { key: 'commissionPct', label: 'Agent commissions (seller)', suffix: '% of price', default: '5.5', slider: { min: 0, max: 8, step: 0.1 } },
    { key: 'sellerOtherPct', label: 'Transfer tax & seller title', suffix: '% of price', default: '0.9', slider: { min: 0, max: 4, step: 0.05 } },
  ],
  outputs: [
    { key: 'buyerClosing', label: 'Buyer closing costs', highlight: true },
    { key: 'cashToClose', label: 'Buyer cash to close' },
    { key: 'buyerPct', label: 'Buyer costs as % of price' },
    { key: 'sellerClosing', label: 'Seller closing costs' },
    { key: 'sellerNet', label: 'Seller net proceeds' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('closing-cost-calculator', locale, key, fb)
    const price = toNumStrict(v.price)
    const downPct = toNum(v.downPct)
    const origPct = toNum(v.origPct)
    const titlePct = toNum(v.titleEscrowPct)
    const fixedFees = toNum(v.fixedFees)
    const taxRate = toNum(v.taxRate)
    const taxMonths = toNum(v.taxMonths)
    const insYear = toNum(v.insYear)
    const commPct = toNum(v.commissionPct)
    const sellerOtherPct = toNum(v.sellerOtherPct)
    if (!(price > 0) || downPct < 0 || downPct > 100 || origPct < 0 || titlePct < 0 || fixedFees < 0
      || taxRate < 0 || taxMonths < 0 || insYear < 0 || commPct < 0 || sellerOtherPct < 0) {
      return {
        buyerClosing: `⚠️ ${T('errInvalid', 'Enter a positive price and non-negative percentages')}`,
        cashToClose: '—', buyerPct: '—', sellerClosing: '—', sellerNet: '—',
        _lender: '—', _title: '—', _fixed: '—', _prepaid: '—',
      }
    }
    const loan = price * (1 - downPct / 100)
    const lenderFees = (loan * origPct) / 100
    const titleEscrow = (price * titlePct) / 100
    const prepaids = (price * taxRate * taxMonths) / 1200 + insYear
    const buyerClosing = lenderFees + titleEscrow + fixedFees + prepaids
    const down = (price * downPct) / 100
    const sellerClosing = (price * (commPct + sellerOtherPct)) / 100
    return {
      buyerClosing: fmtUSD(buyerClosing, 0),
      cashToClose: fmtUSD(buyerClosing + down, 0),
      buyerPct: `${fmtNum((buyerClosing / price) * 100, 2)}%`,
      sellerClosing: fmtUSD(sellerClosing, 0),
      sellerNet: fmtUSD(price - sellerClosing, 0),
      _lender: fmtUSD(lenderFees, 2),
      _title: fmtUSD(titleEscrow, 2),
      _fixed: fmtUSD(fixedFees, 2),
      _prepaid: fmtUSD(prepaids, 2),
    }
  },
  presets: [
    { label: 'Low-cost state', values: { price: '400000', downPct: '20', origPct: '0.5', titleEscrowPct: '0.6', fixedFees: '900', taxRate: '0.6', taxMonths: '2', insYear: '1200', commissionPct: '5', sellerOtherPct: '0.3' } },
    { label: 'High-tax state', values: { price: '400000', downPct: '20', origPct: '0.5', titleEscrowPct: '1.3', fixedFees: '1300', taxRate: '2.1', taxMonths: '6', insYear: '2400', commissionPct: '5.5', sellerOtherPct: '1.8' } },
    { label: 'FHA 3.5% down', values: { price: '400000', downPct: '3.5', origPct: '0.5', titleEscrowPct: '1.0', fixedFees: '1100', taxRate: '1.1', taxMonths: '4', insYear: '1800', commissionPct: '5.5', sellerOtherPct: '0.9' } },
  ],
  chart: {
    title: 'Buyer closing cost breakdown',
    slices: [
      { valueKey: '_lender', label: 'Lender fees', color: 'var(--chart-coral)' },
      { valueKey: '_title', label: 'Title & escrow', color: 'var(--chart-amber)' },
      { valueKey: '_fixed', label: 'Appraisal & fixed', color: 'var(--chart-rust)' },
      { valueKey: '_prepaid', label: 'Prepaids & escrow', color: 'var(--chart-teal)' },
    ],
    centerLabel: 'Buyer total',
  },
  note: '📝 US buyers typically pay 2-5% of the price in closing costs, sellers 6-10% once commissions are counted. Since the 2024 NAR settlement, agent commissions are negotiable — quote them separately. Shop title insurance: prices vary 30%+ between providers for the same coverage.',
})
