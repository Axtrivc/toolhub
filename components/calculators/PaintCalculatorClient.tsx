'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { PaintCalculatorL10n } from '@/lib/i18n/tools-l10n/paint-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'paint-calculator': PaintCalculatorL10n })

// ── 油漆用量 ──
export const PaintCalculatorClient = makeCalculatorClient({
  slug: 'paint-calculator',
  l10n: PaintCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'perimeter', label: 'Room perimeter', suffix: 'm', default: '14', slider: { min: 4, max: 60, step: 0.5 } },
    { key: 'wallHeight', label: 'Wall height', suffix: 'm', default: '2.4', slider: { min: 2, max: 4.5, step: 0.1 } },
    { key: 'doors', label: 'Doors', default: '2', slider: { min: 0, max: 8, step: 1 } },
    { key: 'windows', label: 'Windows', default: '2', slider: { min: 0, max: 10, step: 1 } },
    { key: 'coats', label: 'Coats', default: '2', slider: { min: 1, max: 4, step: 1 } },
    { key: 'unit', label: 'Paint sold in', default: 'liter', options: [
      { label: 'Liters', value: 'liter' },
      { label: 'US gallons', value: 'gallon' },
    ]},
  ],
  outputs: [
    { key: 'paintNeeded', label: 'Paint to buy', highlight: true },
    { key: 'wallArea', label: 'Paintable wall area' },
    { key: 'cans', label: 'Standard cans/buckets' },
    { key: 'assumption', label: 'Coverage assumption' },
  ],
  compute: (v, locale) => {
    const perimeter = toNum(v.perimeter)
    const height = toNum(v.wallHeight)
    const doors = Math.max(0, toNum(v.doors))
    const windows = Math.max(0, toNum(v.windows))
    const coats = Math.min(Math.max(1, Math.round(toNum(v.coats))), 4)
    if (perimeter <= 0 || height <= 0) {
      return { paintNeeded: `⚠️ ${tui('paint-calculator', locale, 'errInvalidDims', 'Enter valid room dimensions')}`, wallArea: '—', cans: '—', assumption: '—' }
    }
    // 开口扣除:门 1.85 m²、窗 1.4 m²;涂布率 10 m²/L(≈400 sq ft/gal 一遍)
    const grossArea = perimeter * height
    const netArea = Math.max(0, grossArea - doors * 1.85 - windows * 1.4)
    const paintLiters = (netArea * coats) / 10
    const buyLiters = Math.ceil(paintLiters * 1.1) // 10% 余量
    return {
      paintNeeded: v.unit === 'gallon' ? `${fmtNum(buyLiters / 3.78541, 1)} gal` : `${buyLiters} L`,
      wallArea: `${fmtNum(netArea, 1)} m² × ${coats} ${tui('paint-calculator', locale, 'unit.coats', 'coats')}`,
      cans: v.unit === 'gallon'
        ? `${Math.ceil(buyLiters / 3.78541)} ${tui('paint-calculator', locale, 'cans.gallon', 'gallon can(s)')}`
        : `${Math.ceil(buyLiters / 2.5)} × ${tui('paint-calculator', locale, 'cans.liter', '2.5 L bucket(s)')}`,
      assumption: tui('paint-calculator', locale, 'assumption', '10 m²/L (400 ft²/gal), +10% margin'),
    }
  },
  chart: { kind: 'compare', title: 'Exact need vs what to buy' },
  compare: (v) => {
    const per = toNum(v.perimeter), h = toNum(v.wallHeight)
    const doors = Math.max(0, toNum(v.doors)), windows = Math.max(0, toNum(v.windows))
    const coats = Math.min(Math.max(1, Math.round(toNum(v.coats))), 4)
    if (!(per > 0) || !(h > 0)) return null
    const net = Math.max(0, per * h - doors * 1.85 - windows * 1.4)
    const exact = (net * coats) / 10
    const buy = Math.ceil(exact * 1.1)
    return {
      rows: [
        { label: 'Exact need', segments: [{ label: 'Liters', value: exact, color: 'var(--chart-coral)' }] },
        { label: 'Buy (with margin)', segments: [{ label: 'Liters', value: buy, color: 'var(--chart-amber)' }] },
      ],
      formatTotal: (n) => `${n.toFixed(1)} L`,
    }
  },
  note: '🎨 Coverage assumes smooth primed walls at the typical 10 m²/L. Textured surfaces, bare drywall, or dramatic color changes eat 20-40% more. Buy one can from the same batch — batch tinting varies.',
})
