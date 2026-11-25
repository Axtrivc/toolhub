'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { CarLeaseCalculatorL10n } from '@/lib/i18n/tools-l10n/car-lease-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'car-lease-calculator': CarLeaseCalculatorL10n })

// ── 车租月供计算器 ──
export const CarLeaseCalculatorClient = makeCalculatorClient({
  slug: 'car-lease-calculator',
  l10n: CarLeaseCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'msrp', label: 'MSRP', suffix: '$', default: '45000', slider: { min: 15000, max: 120000, step: 500 } },
    { key: 'price', label: 'Negotiated price', suffix: '$', default: '41000', slider: { min: 10000, max: 120000, step: 500 } },
    { key: 'residualPct', label: 'Residual value', suffix: '%', default: '55', slider: { min: 30, max: 75, step: 1 } },
    { key: 'moneyFactor', label: 'Money factor', default: '0.00225', slider: { min: 0.0005, max: 0.005, step: 0.00005 } },
    { key: 'months', label: 'Term', suffix: 'mo', default: '36', slider: { min: 12, max: 60, step: 12 } },
    { key: 'down', label: 'Down payment / trade-in', suffix: '$', default: '3000', slider: { min: 0, max: 20000, step: 250 } },
    { key: 'fees', label: 'Capitalized fees', suffix: '$', default: '995', slider: { min: 0, max: 5000, step: 5 } },
  ],
  presets: [
    { label: '36-mo mainstream', values: { msrp: '45000', price: '41000', residualPct: '55', moneyFactor: '0.00225', months: '36', down: '3000', fees: '995' } },
    { label: '24-mo luxury', values: { msrp: '65000', price: '61000', residualPct: '58', moneyFactor: '0.0028', months: '24', down: '4000', fees: '1095' } },
    { label: '48-mo value', values: { msrp: '28000', price: '26500', residualPct: '48', moneyFactor: '0.0019', months: '48', down: '2000', fees: '795' } },
  ],
  outputs: [
    { key: 'monthlyPayment', label: 'Monthly payment (pre-tax)', highlight: true },
    { key: 'depPart', label: 'Depreciation portion' },
    { key: 'rentPart', label: 'Rent (interest) portion' },
    { key: 'aprEquivalent', label: 'APR equivalent', sublabel: 'money factor × 2400' },
    { key: 'totalLeaseCost', label: 'Total lease cost', sublabel: 'Down payment + all payments' },
    { key: 'endBuyout', label: 'Buyout at lease end' },
  ],
  compute: (v, locale) => {
    const msrp = toNumStrict(v.msrp)
    const price = toNumStrict(v.price)
    const residualPct = toNum(v.residualPct)
    const mf = toNum(v.moneyFactor)
    const months = Math.round(toNum(v.months))
    const down = toNum(v.down)
    const fees = toNum(v.fees)
    if (isNaN(msrp) || msrp <= 0 || isNaN(price) || price <= 0 || residualPct < 0 || residualPct > 100 || mf < 0 || months < 12 || months > 60 || down < 0 || fees < 0) {
      return {
        monthlyPayment: `⚠️ ${tui('car-lease-calculator', locale, 'errInvalid', 'Enter positive prices, residual 0-100, non-negative money factor, and 12-60 months')}`,
        depPart: '—', rentPart: '—', aprEquivalent: '—', totalLeaseCost: '—', endBuyout: '—',
      }
    }
    // 首付不能吞掉全部资本成本:滑块区间内(down 最高 $20,000、price 最低 $10,000)
    // 可达 down > price + fees,调整后资本成本转负、月供算出负数 —— 按输入错误报错
    if (down > price + fees) {
      return {
        monthlyPayment: `⚠️ ${tui('car-lease-calculator', locale, 'errDownTooBig', 'Down payment can\'t exceed the negotiated price plus fees — the adjusted cap cost would go negative')}`,
        depPart: '—', rentPart: '—', aprEquivalent: '—', totalLeaseCost: '—', endBuyout: '—',
      }
    }
    const residual = msrp * (residualPct / 100)
    const adjCap = price + fees - down // 调整后资本成本
    const depPart = (adjCap - residual) / months
    const rentPart = (adjCap + residual) * mf // 注意:租金作用于两者之和
    const monthly = depPart + rentPart
    return {
      monthlyPayment: fmtUSD(monthly),
      depPart: fmtUSD(depPart),
      rentPart: fmtUSD(rentPart),
      aprEquivalent: `${fmtNum(mf * 2400, 2)}%`,
      totalLeaseCost: fmtUSD(down + monthly * months, 0),
      endBuyout: fmtUSD(residual, 0),
    }
  },
  chart: {
    title: 'What makes up the payment',
    slices: [
      { valueKey: 'depPart', label: 'Depreciation', color: 'var(--chart-coral)' },
      { valueKey: 'rentPart', label: 'Rent charge', color: 'var(--chart-amber)' },
    ],
    centerLabel: 'Monthly',
  },
  note: '🚗 Money factor × 2400 ≈ APR: 0.00225 ≈ 5.4%. The only truly negotiable lease term is the negotiated price (cap cost) — residual and money factor are set by the lender. Nine out of ten "payment surprises" hide in capitalized fees; check them line by line.',
})
