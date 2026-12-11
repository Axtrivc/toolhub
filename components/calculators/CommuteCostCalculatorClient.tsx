'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { CommuteCostCalculatorL10n } from '@/lib/i18n/tools-l10n/commute-cost-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'commute-cost-calculator': CommuteCostCalculatorL10n })

// ───────────────────────────────────────────
// Commute Cost Calculator (周期性通勤成本)
// ───────────────────────────────────────────
export const CommuteCostCalculatorClient = makeCalculatorClient({
  slug: 'commute-cost-calculator',
  l10n: CommuteCostCalculatorL10n,
  urlState: true,
  sample: { distance: '20', days: '5', weeks: '48', method: 'irs', rate: '0.76', mpg: '28', gasPrice: '3.50', minutes: '30', wage: '30' },
  presets: [
    { label: 'Classic suburban commute', values: { distance: '20', days: '5', weeks: '48', method: 'irs', rate: '0.76', minutes: '30', wage: '30' } },
    { label: 'Hybrid, 2 days in office', values: { distance: '25', days: '2', weeks: '48', method: 'irs', rate: '0.76', minutes: '40', wage: '40' } },
    { label: 'City drive, fuel priced', values: { distance: '8', days: '5', weeks: '48', method: 'fuel', mpg: '24', gasPrice: '3.80', minutes: '25', wage: '25' } },
  ],
  inputs: [
    { key: 'distance', label: 'One-way distance', suffix: 'miles', default: '20', slider: { min: 1, max: 200, step: 1 } },
    { key: 'days', label: 'Days per week', suffix: 'days', default: '5', slider: { min: 1, max: 7, step: 1 } },
    { key: 'weeks', label: 'Working weeks per year', suffix: 'weeks', default: '48', slider: { min: 40, max: 52, step: 1 } },
    { key: 'method', label: 'Costing method', default: 'irs', options: [
      { label: 'Per-mile rate', value: 'irs' },
      { label: 'MPG + gas price', value: 'fuel' },
    ]},
    { key: 'rate', label: 'Rate per mile', suffix: '$', default: '0.76', slider: { min: 0.1, max: 1.5, step: 0.01 } },
    { key: 'mpg', label: 'Fuel economy', suffix: 'MPG', default: '28', slider: { min: 5, max: 60, step: 1 } },
    { key: 'gasPrice', label: 'Gas price', suffix: '$/gal', default: '3.50', slider: { min: 1, max: 10, step: 0.05 } },
    { key: 'minutes', label: 'Commute time, one way', suffix: 'min', default: '30', slider: { min: 5, max: 120, step: 5 } },
    { key: 'wage', label: 'Your after-tax hourly rate', suffix: '$', default: '30', slider: { min: 5, max: 200, step: 1 } },
  ],
  outputs: [
    { key: 'annualCost', label: 'Yearly commute cost', highlight: true },
    { key: 'annualMiles', label: 'Miles per year' },
    { key: 'monthly', label: 'Per month' },
    { key: 'hours', label: 'Hours per year driving' },
    { key: 'timeValue', label: 'Value of those hours' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tui('commute-cost-calculator', locale, k, fb)
    // 核心驱动字段严格解析:距离清空/非法走 ⚠️ 错误卡,而非静默折叠成 0 算出 "$0.00/年"
    const distance = toNumStrict(v.distance)
    const days = toNum(v.days)
    const weeks = toNum(v.weeks)
    const rate = toNum(v.rate)
    const mpg = toNum(v.mpg)
    const gasPrice = toNum(v.gasPrice)
    const minutes = toNum(v.minutes)
    const wage = toNum(v.wage)
    if (Number.isNaN(distance) || distance <= 0) {
      return { annualCost: `⚠️ ${T('errDistance', 'Enter a one-way distance above 0')}`, annualMiles: '—', monthly: '—', hours: '—', timeValue: '—' }
    }
    if (days < 0 || weeks < 0 || rate < 0 || mpg < 0 || gasPrice < 0 || minutes < 0 || wage < 0) {
      return { annualCost: `⚠️ ${T('errInvalid', 'Other values cannot be negative')}`, annualMiles: '—', monthly: '—', hours: '—', timeValue: '—' }
    }
    const annualMiles = distance * 2 * days * weeks
    const annualCost = v.method === 'fuel' ? mpg > 0 ? (annualMiles / mpg) * gasPrice : 0 : annualMiles * rate
    const hours = (minutes * 2 * days * weeks) / 60
    return {
      annualCost: fmtUSD(annualCost),
      annualMiles: `${fmtNum(annualMiles, 0)} mi`,
      monthly: fmtUSD(annualCost / 12),
      hours: `${fmtNum(hours, 0)} h`,
      timeValue: fmtUSD(hours * wage),
    }
  },
  chart: { kind: 'compare', title: 'Money vs time' },
  compare: (v) => {
    const distance = toNumStrict(v.distance)
    const days = toNum(v.days)
    const weeks = toNum(v.weeks)
    const rate = toNum(v.rate)
    const mpg = toNum(v.mpg)
    const gasPrice = toNum(v.gasPrice)
    const minutes = toNum(v.minutes)
    const wage = toNum(v.wage)
    if (Number.isNaN(distance) || distance <= 0 || days < 0 || weeks < 0 || rate < 0 || mpg < 0 || gasPrice < 0 || minutes < 0 || wage < 0) return null
    const annualMiles = distance * 2 * days * weeks
    const annualCost = v.method === 'fuel' ? mpg > 0 ? (annualMiles / mpg) * gasPrice : 0 : annualMiles * rate
    const timeValue = ((minutes * 2 * days * weeks) / 60) * wage
    return {
      rows: [
        { label: 'Car cost', segments: [{ label: 'Annual amount', value: annualCost, color: 'var(--chart-coral)' }] },
        { label: 'Time value', segments: [{ label: 'Annual amount', value: timeValue, color: 'var(--chart-rust)' }] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '🚙 The per-mile method (76¢ is the IRS figure for Jul–Dec 2026) prices the whole car: fuel, tires, depreciation, insurance. The MPG method prices fuel only and understates the real cost by roughly half. Either way, a 30-minute commute costs about six 40-hour weeks per year in time alone. Gas default $3.50 ≈ EIA US regular retail average ($3.464/gal, week of Dec 7, 2026; checked 2026-12).',
})
