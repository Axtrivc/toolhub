'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { CoffeeRatioCalculatorL10n } from '@/lib/i18n/tools-l10n/coffee-ratio-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'coffee-ratio-calculator': CoffeeRatioCalculatorL10n })

// ── 咖啡冲煮比例计算器 ──
export const CoffeeRatioCalculatorClient = makeCalculatorClient({
  slug: 'coffee-ratio-calculator',
  l10n: CoffeeRatioCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'method', label: 'Brew method', default: '16', options: [
      { label: 'Pour-over / drip (1:16)', value: '16' },
      { label: 'AeroPress standard (1:14)', value: '14' },
      { label: 'French press (1:12)', value: '12' },
      { label: 'Cold brew concentrate (1:8)', value: '8' },
      { label: 'Espresso (1:2)', value: '2' },
    ]},
    { key: 'amount', label: 'Amount you know', suffix: 'g', default: '500', slider: { min: 10, max: 2000, step: 10 } },
    { key: 'known', label: 'That amount is', default: 'water', options: [
      { label: 'Water', value: 'water' },
      { label: 'Coffee', value: 'coffee' },
    ]},
  ],
  outputs: [
    { key: 'coffee', label: 'Ground coffee', highlight: true },
    { key: 'water', label: 'Brew water' },
    { key: 'ratio', label: 'Ratio' },
    { key: 'cups', label: 'Cups (8 oz)' },
  ],
  compute: (v, locale) => {
    const ratio = toNumStrict(v.method)
    const amount = toNumStrict(v.amount)
    if (isNaN(ratio) || isNaN(amount) || ratio <= 0 || amount <= 0) {
      return {
        coffee: `⚠️ ${tui('coffee-ratio-calculator', locale, 'errPositive', 'Enter a positive amount')}`,
        water: '—', ratio: '—', cups: '—',
      }
    }
    const water = v.known === 'coffee' ? amount * ratio : amount
    const coffee = v.known === 'coffee' ? amount : amount / ratio
    const cups = water / 236.588
    return {
      coffee: `${fmtNum(coffee, 1)} g`,
      water: `${fmtNum(water, 0)} g`,
      ratio: `1:${ratio}`,
      cups: fmtNum(cups, 1),
    }
  },
  sample: { method: '16', amount: '500', known: 'water' },
  presets: [
    { label: 'Morning mug (350 g water)', values: { method: '16', amount: '350', known: 'water' } },
    { label: 'French press pot (1 L)', values: { method: '12', amount: '1000', known: 'water' } },
    { label: 'Double espresso (18 g in)', values: { method: '2', amount: '18', known: 'coffee' } },
  ],
  chart: { kind: 'compare', title: 'Coffee grams for your water, by method' },
  compare: (v) => {
    const ratio = toNum(v.method)
    const amount = toNum(v.amount)
    if (!(ratio > 0) || !(amount > 0)) return null
    const water = v.known === 'coffee' ? amount * ratio : amount
    const g = (r: number) => water / r
    return {
      rows: [
        { label: 'Espresso 1:2', segments: [{ label: 'Coffee', value: g(2), color: 'var(--chart-ink)' }] },
        { label: 'Cold brew 1:8', segments: [{ label: 'Coffee', value: g(8), color: 'var(--chart-rust)' }] },
        { label: 'French press 1:12', segments: [{ label: 'Coffee', value: g(12), color: 'var(--chart-amber)' }] },
        { label: 'Pour-over 1:16', segments: [{ label: 'Coffee', value: g(16), color: 'var(--chart-amber)' }] },
      ],
      formatTotal: (n) => `${Math.round(n)} g`,
    }
  },
  note: '☕ Balanced drip cups live near 1:15-1:17; French press 1:12, espresso 1:2 by mass (scales, not volume). 1 g water = 1 ml, so grams scale cleanly. When a brew tastes off, adjust grind before you touch the ratio.',
})
