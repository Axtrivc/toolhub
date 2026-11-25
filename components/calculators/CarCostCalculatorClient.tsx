'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { CarCostCalculatorL10n } from '@/lib/i18n/tools-l10n/car-cost-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'car-cost-calculator': CarCostCalculatorL10n })

// ── 养车总成本计算器 ──
export const CarCostCalculatorClient = makeCalculatorClient({
  slug: 'car-cost-calculator',
  l10n: CarCostCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'carPrice', label: 'Car purchase price', suffix: '$', default: '25000', slider: { min: 1000, max: 150000, step: 1000 } },
    { key: 'ownYears', label: 'Years of ownership', suffix: 'yrs', default: '5', slider: { min: 1, max: 20, step: 1 } },
    { key: 'kmPerYear', label: 'Distance driven per year', suffix: 'km', default: '15000', slider: { min: 1000, max: 50000, step: 1000 } },
    { key: 'fuelPrice', label: 'Fuel price', suffix: '$/L', default: '1.6', slider: { min: 0.5, max: 3, step: 0.05 } },
    { key: 'consumption', label: 'Consumption', suffix: 'L/100km', default: '7.5', slider: { min: 3, max: 25, step: 0.5 } },
    { key: 'insurance', label: 'Insurance per year', suffix: '$', default: '1200', slider: { min: 0, max: 10000, step: 100 } },
    { key: 'maintenance', label: 'Maintenance + tires per year', suffix: '$', default: '800', slider: { min: 0, max: 10000, step: 100 } },
    { key: 'resale', label: 'Estimated resale value', suffix: '$', default: '12000', slider: { min: 0, max: 100000, step: 500 } },
  ],
  outputs: [
    { key: 'monthly', label: 'True monthly cost', highlight: true, sublabel: 'All costs ÷ months' },
    { key: 'yearly', label: 'Cost per year' },
    { key: 'perKm', label: 'Cost per km' },
    { key: 'depreciation', label: 'Depreciation total' },
    { key: 'fuel', label: 'Fuel total' },
    { key: 'other', label: 'Insurance + maintenance' },
  ],
  compute: (v, locale) => {
    const price = toNumStrict(v.carPrice)
    const years = toNum(v.ownYears)
    const kmY = toNum(v.kmPerYear)
    const fuelP = toNum(v.fuelPrice)
    const cons = toNum(v.consumption)
    const ins = toNum(v.insurance)
    const maint = toNum(v.maintenance)
    const resale = toNum(v.resale)
    if (isNaN(price) || price <= 0 || years <= 0 || kmY < 0 || fuelP < 0 || cons < 0 || ins < 0 || maint < 0 || resale < 0 || resale > price) {
      return {
        monthly: `⚠️ ${tui('car-cost-calculator', locale, 'errInvalid', 'Enter valid values (resale must not exceed the purchase price)')}`,
        yearly: '—', perKm: '—', depreciation: '—', fuel: '—', other: '—',
      }
    }
    const dep = price - resale
    const fuelTotal = (kmY * cons) / 100 * fuelP * years
    const otherTotal = (ins + maint) * years
    const total = dep + fuelTotal + otherTotal
    const months = years * 12
    const km = kmY * years
    return {
      monthly: fmtUSD(total / months),
      yearly: fmtUSD(total / years),
      perKm: km > 0 ? `$${fmtNum(total / km, 3)}` : '—',
      depreciation: fmtUSD(dep),
      fuel: fmtUSD(fuelTotal),
      other: fmtUSD(otherTotal),
    }
  },
  chart: {
    title: 'Where the money goes',
    slices: [
      { valueKey: 'depreciation', label: 'Depreciation', color: 'var(--chart-coral)' },
      { valueKey: 'fuel', label: 'Fuel', color: 'var(--chart-amber)' },
      { valueKey: 'other', label: 'Insurance + maintenance', color: 'var(--chart-rust)' },
    ],
    centerLabel: 'Total',
  },
  note: '🚗 Depreciation (purchase − resale) is usually the single biggest cost — new cars lose 20-30% in year one. Financing interest, parking, tolls and registration are not included; add them to insurance if significant.',
})
