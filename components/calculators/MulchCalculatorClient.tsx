'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { MulchCalculatorL10n } from '@/lib/i18n/tools-l10n/mulch-calculator'

// ─────────────────────────────────────────────────────────────
// Mulch Calculator(覆盖物:面积×铺厚 → yd³ + 袋数与价格)
// ─────────────────────────────────────────────────────────────
export const MulchCalculatorClient = makeCalculatorClient({
  slug: 'mulch-calculator',
  l10n: MulchCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Flower bed 10×4 @ 2″', values: { length: '10', width: '4', depth: '2' } },
    { label: 'Refresh 20×10 @ 3″', values: { length: '20', width: '10', depth: '3' } },
    { label: 'Playground 20×20 @ 9″', values: { length: '20', width: '20', depth: '9' } },
  ],
  inputs: [
    { key: 'length', label: 'Bed length', suffix: 'ft', default: '20', slider: { min: 1, max: 300, step: 1 } },
    { key: 'width', label: 'Bed width', suffix: 'ft', default: '10', slider: { min: 1, max: 200, step: 1 } },
    { key: 'depth', label: 'Mulch depth', suffix: 'in', default: '3', slider: { min: 1, max: 12, step: 0.5 } },
    { key: 'bagSize', label: 'Bag size', default: '2', options: [
      { label: '2 ft³ bags', value: '2' },
      { label: '3 ft³ bags', value: '3' },
    ]},
    { key: 'price', label: 'Price per bag', suffix: '$', default: '4.50', slider: { min: 0, max: 20, step: 0.25 } },
  ],
  outputs: [
    { key: 'mulchYd', label: 'Mulch needed', highlight: true },
    { key: 'mulchCf', label: 'Volume in cubic feet' },
    { key: 'bags2cf', label: 'Bags (2 ft³)' },
    { key: 'bags3cf', label: 'Bags (3 ft³)' },
    { key: 'cost', label: 'Bagged cost' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tuiFromEntry(MulchCalculatorL10n, locale, k, fb)
    const l = toNumStrict(v.length), w = toNumStrict(v.width), d = toNumStrict(v.depth)
    if (!(l > 0) || !(w > 0) || !(d > 0)) {
      return {
        mulchYd: `⚠️ ${T('errDims', 'Enter valid bed dimensions')}`,
        mulchCf: '—', bags2cf: '—', bags3cf: '—', cost: '—',
      }
    }
    const cf = l * w * (d / 12)
    const bags2 = Math.ceil(cf / 2)
    const bags3 = Math.ceil(cf / 3)
    const price = Math.max(0, toNum(v.price))
    const bags = v.bagSize === '3' ? bags3 : bags2
    return {
      mulchYd: `${fmtNum(cf / 27, 2)} yd³`,
      mulchCf: `${fmtNum(cf, 1)} ft³`,
      bags2cf: fmtNum(bags2, 0),
      bags3cf: fmtNum(bags3, 0),
      cost: fmtUSD(bags * price),
    }
  },
  chart: { kind: 'compare', title: 'Cost by mulch depth' },
  compare: (v) => {
    const l = toNum(v.length), w = toNum(v.width), price = Math.max(0, toNum(v.price))
    if (!(l > 0) || !(w > 0) || price <= 0) return null
    const bagSize = v.bagSize === '3' ? 3 : 2
    const costAt = (depth: number) => Math.ceil((l * w * depth) / 12 / bagSize) * price
    return {
      rows: [
        { label: '2″ depth', segments: [{ label: 'Cost', value: costAt(2), color: 'var(--chart-teal)' }] },
        { label: '3″ depth', segments: [{ label: 'Cost', value: costAt(3), color: 'var(--chart-coral)' }] },
        { label: '4″ depth', segments: [{ label: 'Cost', value: costAt(4), color: 'var(--chart-amber)' }] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '🌿 One cubic yard covers 324 ft² at 1 inch — 108 ft² at the standard 3″. Playground fall zones need 9-12″ of certified engineered wood fiber, not decorative mulch.',
})
