'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { RoofingCalculatorL10n } from '@/lib/i18n/tools-l10n/roofing-calculator'

// ─────────────────────────────────────────────────────────────
// Roofing Calculator(屋面:footprint×坡度系数 → squares + 瓦束 + 毡卷)
// 坡度系数(标准乘数):4/12=1.054 5/12=1.083 6/12=1.118 7/12=1.158 8/12=1.202 9/12=1.250
// ─────────────────────────────────────────────────────────────
export const RoofingCalculatorClient = makeCalculatorClient({
  slug: 'roofing-calculator',
  l10n: RoofingCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Gable 30×20, 6/12', values: { length: '30', width: '20', pitch: '6', waste: '10' } },
    { label: 'Bungalow 40×30, 8/12', values: { length: '40', width: '30', pitch: '8', waste: '12' } },
    { label: 'Shed 12×10, 4/12', values: { length: '12', width: '10', pitch: '4', waste: '5' } },
  ],
  inputs: [
    { key: 'length', label: 'Building length', suffix: 'ft', default: '30', slider: { min: 5, max: 200, step: 1 } },
    { key: 'width', label: 'Building width (incl. both slopes)', suffix: 'ft', default: '20', slider: { min: 5, max: 200, step: 1 } },
    { key: 'pitch', label: 'Roof pitch', default: '6', options: [
      { label: '4/12', value: '4' },
      { label: '5/12', value: '5' },
      { label: '6/12', value: '6' },
      { label: '7/12', value: '7' },
      { label: '8/12', value: '8' },
      { label: '9/12', value: '9' },
    ]},
    { key: 'waste', label: 'Waste allowance', suffix: '%', default: '10', slider: { min: 5, max: 25, step: 1 } },
  ],
  outputs: [
    { key: 'bundles', label: 'Shingle bundles', highlight: true, sublabel: '3 bundles per square' },
    { key: 'roofArea', label: 'Roof surface area' },
    { key: 'squares', label: 'Roofing squares', sublabel: '1 square = 100 ft²' },
    { key: 'buySq', label: 'Squares to buy', sublabel: 'Waste included' },
    { key: 'rolls', label: 'Underlayment rolls', sublabel: '400 ft² per roll' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tuiFromEntry(RoofingCalculatorL10n, locale, k, fb)
    const l = toNumStrict(v.length), w = toNumStrict(v.width)
    if (!(l > 0) || !(w > 0)) {
      return {
        bundles: `⚠️ ${T('errDims', 'Enter valid building footprint')}`,
        roofArea: '—', squares: '—', buySq: '—', rolls: '—',
      }
    }
    const factors: Record<string, number> = { '4': 1.054, '5': 1.083, '6': 1.118, '7': 1.158, '8': 1.202, '9': 1.25 }
    const factor = factors[v.pitch] ?? 1.118
    const waste = Math.min(Math.max(toNum(v.waste), 0), 50)
    const area = l * w * factor
    const buyArea = area * (1 + waste / 100)
    const buySq = buyArea / 100
    return {
      bundles: fmtNum(Math.ceil(buySq * 3), 0),
      roofArea: `${fmtNum(area, 0)} ft²`,
      squares: `${fmtNum(area / 100, 2)} sq`,
      buySq: `${fmtNum(buySq, 2)} sq`,
      rolls: fmtNum(Math.ceil(buyArea / 400), 0),
    }
  },
  chart: { kind: 'compare', title: 'Bundles rise with pitch' },
  compare: (v) => {
    const l = toNum(v.length), w = toNum(v.width)
    if (!(l > 0) || !(w > 0)) return null
    const waste = Math.min(Math.max(toNum(v.waste), 0), 50)
    const bundlesAt = (factor: number) => Math.ceil((l * w * factor * (1 + waste / 100)) / 100 * 3)
    return {
      rows: [
        { label: '4/12 pitch', segments: [{ label: 'Bundles', value: bundlesAt(1.054), color: 'var(--chart-teal)' }] },
        { label: '6/12 pitch', segments: [{ label: 'Bundles', value: bundlesAt(1.118), color: 'var(--chart-coral)' }] },
        { label: '9/12 pitch', segments: [{ label: 'Bundles', value: bundlesAt(1.25), color: 'var(--chart-ink)' }] },
      ],
      formatTotal: (n) => `${fmtNum(Math.round(n), 0)}`,
    }
  },
  note: '🏠 Three bundles per square holds only for 3-tab shingles — architectural lines often run 4-5 bundles per square, so check the wrapper. Measure the footprint from the ground; the pitch factor turns it into roof area.',
})
