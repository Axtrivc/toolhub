'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum } from '@/lib/format'
import { FuelCostCalculatorL10n } from '@/lib/i18n/tools-l10n/fuel-cost-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'fuel-cost-calculator': FuelCostCalculatorL10n })

/**
 * 第十一批:2025-08 新增第二批(工厂配置驱动)
 * Fuel / Subscription / Overtime / Take-home / Wedding / Amortization
 * Heart-rate / Caffeine / Steps-to-calories / Paint / Dog-age
 */

// ── 油费计算器 ──
export const FuelCostCalculatorClient = makeCalculatorClient({
  slug: 'fuel-cost-calculator',
  l10n: FuelCostCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'distance', label: 'Distance', suffix: 'km', default: '450', slider: { min: 1, max: 3000, step: 10 } },
    { key: 'consumption', label: 'Consumption', suffix: 'L/100km', default: '7.5', slider: { min: 3, max: 20, step: 0.1 } },
    { key: 'price', label: 'Fuel price', suffix: '$/L', default: '1.65', slider: { min: 0.5, max: 3, step: 0.01 } },
    { key: 'people', label: 'Split between people', default: '1', slider: { min: 1, max: 10, step: 1 } },
    { key: 'roundTrip', label: 'Trip type', default: 'one', options: [
      { label: 'One way', value: 'one' },
      { label: 'Round trip (×2)', value: 'round' },
    ]},
  ],
  outputs: [
    { key: 'totalCost', label: 'Total fuel cost', highlight: true },
    { key: 'perPerson', label: 'Per person' },
    { key: 'liters', label: 'Fuel needed' },
    { key: 'per100', label: 'Cost per 100 km' },
  ],
  compute: (v, locale) => {
    const distance = toNum(v.distance)
    const consumption = toNum(v.consumption)
    const price = toNum(v.price)
    const people = Math.max(1, Math.round(toNum(v.people)))
    if (distance < 0 || consumption < 0 || price < 0) {
      return { totalCost: `⚠️ ${tui('fuel-cost-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`, perPerson: '—', liters: '—', per100: '—' }
    }
    const dist = v.roundTrip === 'round' ? distance * 2 : distance
    const liters = (dist * consumption) / 100
    const total = liters * price
    return {
      totalCost: fmtUSD(total),
      perPerson: fmtUSD(total / people),
      liters: `${fmtNum(liters, 1)} L`,
      per100: fmtUSD(consumption * price),
    }
  },
  presets: [
    { label: 'Weekend getaway', values: { distance: '180', consumption: '7.5', price: '1.65', people: '2', roundTrip: 'round' } },
    { label: 'Weekly commute', values: { distance: '40', consumption: '9', price: '1.8', people: '1', roundTrip: 'round' } },
    { label: '1000 km road trip', values: { distance: '1000', consumption: '6.5', price: '1.7', people: '3', roundTrip: 'one' } },
  ],
  chart: { kind: 'compare', title: 'One way vs round trip' },
  compare: (v) => {
    const d = toNum(v.distance), c = toNum(v.consumption), p = toNum(v.price)
    if (!(d >= 0) || !(c >= 0) || !(p >= 0)) return null
    const cost = (dist: number) => (dist * c / 100) * p
    return {
      rows: [
        { label: 'One way', segments: [{ label: 'Fuel cost', value: cost(d), color: 'var(--chart-coral)' }] },
        { label: 'Round trip', segments: [{ label: 'Fuel cost', value: cost(d * 2), color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '⛽ Highway driving typically beats city consumption by 20-30%; use your real-world average from the trip computer for accuracy. Metric and imperial users: enter km/L/price-per-liter or convert once.',
})
