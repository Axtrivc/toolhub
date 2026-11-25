'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum } from '@/lib/format'
import { markupCalculatorL10n } from '@/lib/i18n/tools-l10n/markup-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'markup-calculator': markupCalculatorL10n })

// ── 金融类 ──

export const MarkupCalculatorClient = makeCalculatorClient({
  slug: 'markup-calculator',
  l10n: markupCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'cost', label: 'Cost', suffix: '$', default: '50' },
    { key: 'markup', label: 'Markup', suffix: '%', default: '40', slider: { min: 0, max: 300, step: 5 } },
  ],
  outputs: [
    { key: 'profit', label: 'Profit per unit' },
    { key: 'price', label: 'Selling price', highlight: true },
    { key: 'margin', label: 'Profit margin' },
  ],
  compute: (v, locale) => {
    const cost = toNum(v.cost)
    const markup = toNum(v.markup)
    // 负成本/负加价会输出负售价,且负/负相除伪装出「正毛利率」的荒谬结果
    if (cost < 0 || markup < 0) {
      return {
        profit: '—',
        price: `⚠️ ${tui('markup-calculator', locale, 'errNonNegative', 'Cost and markup cannot be negative')}`,
        margin: '—',
        cost: '—',
      }
    }
    const profit = cost * (markup / 100)
    const price = cost + profit
    const margin = price > 0 ? (profit / price) * 100 : 0
    return {
      profit: fmtUSD(profit),
      price: fmtUSD(price),
      margin: `${fmtNum(margin, 1)}%`,
      cost: fmtUSD(cost),
    }
  },
  note: '💰 Markup is on COST (cost × markup%). Margin is on PRICE (profit/price). They are NOT the same.',
  chart: {
    title: 'Selling Price: Cost vs Profit',
    centerLabel: 'Price',
    slices: [
      { valueKey: 'cost', label: 'Cost', color: 'var(--chart-muted)' },
      { valueKey: 'profit', label: 'Profit', color: 'var(--chart-teal)' },
    ],
  },
})
