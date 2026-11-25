'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNumStrict } from '@/lib/format'
import { DiaperCostCalculatorL10n } from '@/lib/i18n/tools-l10n/diaper-cost-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'diaper-cost-calculator': DiaperCostCalculatorL10n })

// ─────────────────────────────────────────────
// Diaper Cost Calculator(尿布开销,含布尿布对比)
// ─────────────────────────────────────────────
const DAYS_PER_MONTH = 30.44

export const DiaperCostCalculatorClient = makeCalculatorClient({
  slug: 'diaper-cost-calculator',
  l10n: DiaperCostCalculatorL10n,
  urlState: true,
  sample: { perDay: '7', cost: '0.28', months: '30', clothCost: '600' },
  presets: [
    { label: 'Newborn (0-3 mo)', values: { perDay: '10', cost: '0.30', months: '33', clothCost: '600' } },
    { label: '6-12 months', values: { perDay: '7', cost: '0.26', months: '24', clothCost: '600' } },
    { label: 'Toddler (12-24 mo)', values: { perDay: '5', cost: '0.24', months: '12', clothCost: '600' } },
    { label: 'Potty training stretch', values: { perDay: '4', cost: '0.22', months: '8', clothCost: '600' } },
  ],
  inputs: [
    { key: 'perDay', label: 'Diapers per day', default: '7', slider: { min: 1, max: 15, step: 1 } },
    { key: 'cost', label: 'Cost per diaper', suffix: '$', default: '0.28', slider: { min: 0.05, max: 1, step: 0.01 } },
    { key: 'months', label: 'Total months in diapers', default: '30', slider: { min: 6, max: 48, step: 1 } },
    { key: 'clothCost', label: 'Cloth system cost (one-off)', suffix: '$', default: '600', slider: { min: 0, max: 1500, step: 50 } },
  ],
  outputs: [
    { key: 'monthly', label: 'Monthly cost', highlight: true },
    { key: 'yearly', label: 'Yearly cost' },
    { key: 'total', label: 'Total until potty training' },
    { key: 'clothSave', label: 'Saved with cloth' },
  ],
  compute: (v, locale) => {
    const perDay = toNumStrict(v.perDay)
    const cost = toNumStrict(v.cost)
    const months = toNumStrict(v.months)
    const cloth = toNumStrict(v.clothCost)
    if ([perDay, cost, months, cloth].some((n) => Number.isNaN(n)) || perDay <= 0 || cost < 0 || months <= 0 || cloth < 0) {
      return {
        monthly: `⚠️ ${tui('diaper-cost-calculator', locale, 'errInvalid', 'Values cannot be negative and diapers/day must be > 0')}`,
        yearly: '—', total: '—', clothSave: '—',
      }
    }
    // 30.44 天/月、365 天/年的口径:monthly 与 yearly 互相一致(monthly × 12 ≈ yearly×30.44/30.44)
    const perMonth = perDay * cost * DAYS_PER_MONTH
    const perYear = perDay * cost * 365
    const totalCost = perDay * cost * DAYS_PER_MONTH * months
    return {
      monthly: fmtUSD(perMonth),
      yearly: fmtUSD(perYear),
      total: fmtUSD(totalCost),
      clothSave: fmtUSD(totalCost - cloth),
    }
  },
  chart: { kind: 'compare', title: 'Disposable vs cloth (whole diapering period)' },
  compare: (v) => {
    const perDay = toNumStrict(v.perDay)
    const cost = toNumStrict(v.cost)
    const months = toNumStrict(v.months)
    const cloth = toNumStrict(v.clothCost)
    if ([perDay, cost, months, cloth].some((n) => Number.isNaN(n)) || perDay <= 0 || cost < 0 || months <= 0 || cloth < 0) return null
    const totalCost = perDay * cost * DAYS_PER_MONTH * months
    return {
      rows: [
        { label: 'Disposable', segments: [{ label: 'Total cost', value: totalCost, color: 'var(--chart-coral)' }] },
        { label: 'Cloth', segments: [{ label: 'Total cost', value: cloth, color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  note: '🧷 First year alone runs 2,500-3,000 diapers. Buying by the box drops the per-diaper price from ~$0.35 to $0.20-0.25. The cloth total ignores extra laundry (~$0.50-1.00 per load) — add it for a fair fight.',
})
