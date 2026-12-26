'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum } from '@/lib/format'
import { ElectricityCostCalculatorL10n } from '@/lib/i18n/tools-l10n/electricity-cost-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'electricity-cost-calculator': ElectricityCostCalculatorL10n })

// ── 电费计算器 ──
export const ElectricityCostCalculatorClient = makeCalculatorClient({
  slug: 'electricity-cost-calculator',
  l10n: ElectricityCostCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'watts', label: 'Power rating', suffix: 'W', default: '1500', slider: { min: 10, max: 5000, step: 10 } },
    { key: 'hours', label: 'Hours used per day', suffix: 'h', default: '4', slider: { min: 0, max: 24, step: 0.5 } },
    { key: 'rate', label: 'Electricity rate', suffix: '$/kWh', default: '0.18', slider: { min: 0, max: 1, step: 0.01 } },
  ],
  outputs: [
    { key: 'daily', label: 'Cost per day', highlight: true },
    { key: 'monthly', label: 'Cost per month' },
    { key: 'yearly', label: 'Cost per year' },
    { key: 'kwh', label: 'Energy per day' },
  ],
  compute: (v, locale) => {
    const watts = toNum(v.watts)
    const hours = toNum(v.hours)
    const rate = toNum(v.rate)
    if (watts < 0 || hours < 0 || rate < 0 || hours > 24) {
      return { daily: `⚠️ ${tui('electricity-cost-calculator', locale, 'errInvalid', 'Values must be non-negative and hours ≤ 24')}`, monthly: '—', yearly: '—', kwh: '—' }
    }
    const kwhDay = (watts * hours) / 1000
    const daily = kwhDay * rate
    return {
      // 金额走 fmtUSD(恒两位小数):fmtNum 会吞尾零,"$0.90" 变 "$0.9"
      daily: fmtUSD(daily),
      monthly: fmtUSD(daily * 30.44),
      yearly: fmtUSD(daily * 365),
      kwh: `${fmtNum(kwhDay, 2)} kWh`,
    }
  },
  chart: { kind: 'compare', title: 'Cost ladder' },
  compare: (v) => {
    const daily = (toNum(v.watts) * toNum(v.hours)) / 1000 * toNum(v.rate)
    if (!(daily >= 0)) return null
    return {
      rows: [
        { label: 'Per day', segments: [{ label: 'Cost', value: daily, color: 'var(--chart-coral)' }] },
        { label: 'Per month', segments: [{ label: 'Cost', value: daily * 30.44, color: 'var(--chart-coral)' }] },
        { label: 'Per year', segments: [{ label: 'Cost', value: daily * 365, color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '⚡ Default rate $0.18/kWh uses the EIA 2026-09 baseline (18.17¢/kWh US residential average, checked 2026-12; edit to match your own utility bill). Find wattage on the appliance label or spec sheet: heaters and dryers (1500-5000 W) dwarf laptops (≈50 W).',
})
