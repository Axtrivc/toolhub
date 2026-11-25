'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { GravelCalculatorL10n } from '@/lib/i18n/tools-l10n/gravel-calculator'

// ─────────────────────────────────────────────────────────────
// Gravel Calculator(砾石:面积×厚度 → yd³ + 吨数,按材料密度)
// 密度口径(松散堆置惯例):碎石 2,700 / 豌豆砾石 2,600 / 干砂 2,500 lb/yd³
// ─────────────────────────────────────────────────────────────
export const GravelCalculatorClient = makeCalculatorClient({
  slug: 'gravel-calculator',
  l10n: GravelCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Driveway 20×30 @ 4″', values: { length: '30', width: '20', depth: '4', material: 'crushed' } },
    { label: 'Garden path @ 2″', values: { length: '20', width: '3', depth: '2', material: 'pea' } },
    { label: 'French drain trench', values: { length: '50', width: '1.5', depth: '10', material: 'crushed' } },
  ],
  inputs: [
    { key: 'length', label: 'Area length', suffix: 'ft', default: '20', slider: { min: 1, max: 400, step: 1 } },
    { key: 'width', label: 'Area width', suffix: 'ft', default: '10', slider: { min: 1, max: 200, step: 1 } },
    { key: 'depth', label: 'Depth', suffix: 'in', default: '3', slider: { min: 1, max: 24, step: 0.5 } },
    { key: 'material', label: 'Material', default: 'crushed', options: [
      // 标签保持 ≤10 字符:3 段分段控件在 375px 下每段约 78px 可用,密度数值放 note
      { label: 'Crushed', value: 'crushed' },
      { label: 'Pea gravel', value: 'pea' },
      { label: 'Dry sand', value: 'sand' },
    ]},
    { key: 'price', label: 'Price per ton', suffix: '$', default: '45', slider: { min: 0, max: 200, step: 1 } },
  ],
  outputs: [
    { key: 'tons', label: 'Weight to order', highlight: true },
    { key: 'yd3', label: 'Volume in cubic yards' },
    { key: 'cf', label: 'Volume in cubic feet' },
    { key: 'cost', label: 'Material cost' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tuiFromEntry(GravelCalculatorL10n, locale, k, fb)
    const l = toNumStrict(v.length), w = toNumStrict(v.width), d = toNumStrict(v.depth)
    if (!(l > 0) || !(w > 0) || !(d > 0)) {
      return {
        tons: `⚠️ ${T('errDims', 'Enter valid area and depth')}`,
        yd3: '—', cf: '—', cost: '—',
      }
    }
    const lbPerYd = v.material === 'pea' ? 2600 : v.material === 'sand' ? 2500 : 2700
    const cf = l * w * (d / 12)
    const yd = cf / 27
    const tons = (yd * lbPerYd) / 2000
    const price = Math.max(0, toNum(v.price))
    return {
      tons: `${fmtNum(tons, 2)} US tons`,
      yd3: `${fmtNum(yd, 2)} yd³`,
      cf: `${fmtNum(cf, 1)} ft³`,
      cost: fmtUSD(tons * price),
    }
  },
  chart: { kind: 'compare', title: 'Same volume, different materials' },
  compare: (v) => {
    const l = toNum(v.length), w = toNum(v.width), d = toNum(v.depth)
    if (!(l > 0) || !(w > 0) || !(d > 0)) return null
    const yd = (l * w * d) / 12 / 27
    return {
      rows: [
        { label: 'Crushed stone', segments: [{ label: 'Weight', value: (yd * 2700) / 2000, color: 'var(--chart-coral)' }] },
        { label: 'Pea gravel', segments: [{ label: 'Weight', value: (yd * 2600) / 2000, color: 'var(--chart-teal)' }] },
        { label: 'Sand (dry)', segments: [{ label: 'Weight', value: (yd * 2500) / 2000, color: 'var(--chart-amber)' }] },
      ],
      formatTotal: (n) => `${fmtNum(n, 2)} t`,
    }
  },
  note: '🪨 Quarries bill by the ton, not the yard: crushed stone ≈2,700 lb/yd³ (1.35 tons), pea gravel 2,600, dry sand 2,500. Delivered loads step in 1-10 yd³ truck tiers — a two-car driveway (≈600 ft² at 4″) lands near 10 tons.',
})
