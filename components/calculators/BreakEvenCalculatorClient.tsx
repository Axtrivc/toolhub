'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum } from '@/lib/format'
import { breakEvenCalculatorL10n } from '@/lib/i18n/tools-l10n/break-even-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'break-even-calculator': breakEvenCalculatorL10n })

// ───────────────────────────────────────────
// Break-Even Point Calculator(盈亏平衡点计算器)
// ───────────────────────────────────────────
export const BreakEvenCalculatorClient = makeCalculatorClient({
  slug: 'break-even-calculator',
  l10n: breakEvenCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Handmade Product', values: { fixed: '2000', price: '35', variable: '12' } },
    { label: 'SaaS Startup', values: { fixed: '12000', price: '29', variable: '4' } },
    { label: 'Coffee Shop', values: { fixed: '9000', price: '5.5', variable: '1.8' } },
  ],
  inputs: [
    { key: 'fixed', label: 'Fixed costs (monthly)', suffix: '$', default: '5000', slider: { min: 0, max: 50000, step: 100 } },
    { key: 'price', label: 'Price per unit', suffix: '$', default: '25', slider: { min: 1, max: 500, step: 1 } },
    { key: 'variable', label: 'Variable cost per unit', suffix: '$', default: '10', slider: { min: 0, max: 400, step: 1 } },
  ],
  outputs: [
    { key: 'beUnits', label: 'Break-even units', highlight: true, sublabel: 'Units to cover fixed costs' },
    { key: 'beRevenue', label: 'Break-even revenue' },
    { key: 'contribution', label: 'Contribution margin / unit' },
    { key: 'cmRatio', label: 'Contribution margin ratio' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('break-even-calculator', locale, key, fb)
    const fixed = toNum(v.fixed)
    const price = toNum(v.price)
    const variable = toNum(v.variable)
    if (fixed < 0 || variable < 0 || !Number.isFinite(fixed) || !Number.isFinite(price) || !Number.isFinite(variable)) {
      return {
        beUnits: `⚠️ ${T('errInvalid', 'Enter valid non-negative costs')}`,
        beRevenue: '—', contribution: '—', cmRatio: '—',
      }
    }
    const cm = price - variable
    if (cm <= 0) {
      return {
        beUnits: `⚠️ ${T('errMargin', 'Price must be greater than variable cost per unit')}`,
        beRevenue: '—', contribution: '—', cmRatio: '—',
      }
    }
    const units = Math.ceil(fixed / cm)
    return {
      beUnits: fmtNum(units, 0),
      beRevenue: fmtUSD(units * price, 0),
      contribution: fmtUSD(cm),
      cmRatio: `${fmtNum((cm / price) * 100, 1)}%`,
    }
  },
  chart: { kind: 'compare', title: 'Where Each Sale Goes' },
  compare: (v) => {
    const price = toNum(v.price)
    const variable = toNum(v.variable)
    if (!(price > 0) || !(variable >= 0) || variable >= price) return null
    return {
      rows: [
        {
          label: 'Price per unit',
          segments: [
            { label: 'Variable cost', value: variable, color: 'var(--chart-ink)' },
            { label: 'Contribution margin', value: price - variable, color: 'var(--chart-teal)' },
          ],
        },
      ],
      formatTotal: (nn) => fmtUSD(nn),
    }
  },
  note: '📊 Break-even = Fixed Costs ÷ (Price − Variable Cost). Every sale before break-even chips away at fixed costs; every sale after it contributes pure margin. The contribution margin ratio tells you what share of each revenue dollar is available to cover fixed costs.',
})
