'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum } from '@/lib/format'
import { profitMarginCalculatorL10n } from '@/lib/i18n/tools-l10n/profit-margin-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'profit-margin-calculator': profitMarginCalculatorL10n })

// ───────────────────────────────────────────
// Profit Margin & Markup Calculator(利润率与加价率四方联动)
// ───────────────────────────────────────────
export const ProfitMarginCalculatorClient = makeCalculatorClient({
  slug: 'profit-margin-calculator',
  l10n: profitMarginCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Keystone Markup (100%)', values: { mode: 'markup', value: '100' } },
    { label: '50% Margin Target', values: { mode: 'margin', value: '50' } },
    { label: 'Retail Rule (30% Margin)', values: { mode: 'margin', value: '30' } },
  ],
  inputs: [
    { key: 'cost', label: 'Cost (your cost per unit)', suffix: '$', default: '40' },
    {
      key: 'mode',
      label: 'Second value you know',
      default: 'markup',
      options: [
        { label: 'Selling price', value: 'price' },
        { label: 'Profit margin (% of price)', value: 'margin' },
        { label: 'Markup (% of cost)', value: 'markup' },
      ],
    },
    { key: 'value', label: 'Known value', default: '100', placeholder: '100' },
  ],
  outputs: [
    { key: 'price', label: 'Selling price', highlight: true },
    { key: 'profit', label: 'Profit per unit' },
    { key: 'margin', label: 'Profit margin', sublabel: 'Profit ÷ price' },
    { key: 'markup', label: 'Markup', sublabel: 'Profit ÷ cost' },
    { key: 'multiplier', label: 'Cost multiplier' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('profit-margin-calculator', locale, key, fb)
    const cost = toNum(v.cost)
    const value = toNum(v.value)
    if (cost <= 0 || !Number.isFinite(cost) || !Number.isFinite(value)) {
      return {
        price: `⚠️ ${T('errInvalid', 'Cost must be greater than 0')}`,
        profit: '—', margin: '—', markup: '—', multiplier: '—', costOut: '—',
      }
    }
    let price: number
    if (v.mode === 'price') {
      price = value
      if (price < cost) {
        return {
          price: `⚠️ ${T('errBelowCost', 'Selling price is below cost — no profit possible')}`,
          profit: '—', margin: '—', markup: '—', multiplier: '—', costOut: '—',
        }
      }
    } else if (v.mode === 'margin') {
      // margin = profit / price → price = cost / (1 − margin%)
      if (!(value > 0) || value >= 100) {
        return {
          price: `⚠️ ${T('errMarginRange', 'Margin must be between 0% and 100%')}`,
          profit: '—', margin: '—', markup: '—', multiplier: '—', costOut: '—',
        }
      }
      price = cost / (1 - value / 100)
    } else {
      // markup = profit / cost → price = cost × (1 + markup%)
      if (value < 0) {
        return {
          price: `⚠️ ${T('errNonNegative', 'Markup cannot be negative')}`,
          profit: '—', margin: '—', markup: '—', multiplier: '—', costOut: '—',
        }
      }
      price = cost * (1 + value / 100)
    }
    const profit = price - cost
    const margin = (profit / price) * 100
    const markup = (profit / cost) * 100
    return {
      price: fmtUSD(price),
      profit: fmtUSD(profit),
      margin: `${fmtNum(margin, 1)}%`,
      markup: `${fmtNum(markup, 1)}%`,
      multiplier: `× ${fmtNum(price / cost, 2)}`,
      costOut: fmtUSD(cost),
    }
  },
  chart: {
    title: 'Selling Price: Cost vs Profit',
    centerLabel: 'Price',
    slices: [
      { valueKey: 'costOut', label: 'Cost', color: 'var(--chart-muted)' },
      { valueKey: 'profit', label: 'Profit', color: 'var(--chart-teal)' },
    ],
  },
  note: '💡 Margin and markup are NOT the same: a 100% markup (doubling your cost) is only a 50% margin. Margin divides profit by PRICE; markup divides profit by COST. Mixing them up is the #1 pricing mistake in e-commerce.',
})
