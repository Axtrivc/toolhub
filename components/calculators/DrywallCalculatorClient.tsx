'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { DrywallCalculatorL10n } from '@/lib/i18n/tools-l10n/drywall-calculator'

// ─────────────────────────────────────────────────────────────
// Drywall Calculator(石膏板:面积 → 板数 + 螺丝 + 嵌缝膏)
// 惯例:螺丝 ≈ 每 250 ft² 一磅(约 300 颗/lb);嵌缝膏 ≈ 0.01 gal/ft²
// ─────────────────────────────────────────────────────────────
export const DrywallCalculatorClient = makeCalculatorClient({
  slug: 'drywall-calculator',
  l10n: DrywallCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Bedroom 12×10', values: { perimeter: '44', height: '8', ceilL: '12', ceilW: '10' } },
    { label: 'Garage 24×24', values: { perimeter: '96', height: '9', ceilL: '24', ceilW: '24' } },
    { label: 'Basement 30×14', values: { perimeter: '88', height: '8', ceilL: '30', ceilW: '14' } },
  ],
  inputs: [
    { key: 'perimeter', label: 'Wall perimeter (all walls)', suffix: 'ft', default: '40', slider: { min: 10, max: 400, step: 2 } },
    { key: 'height', label: 'Wall height', suffix: 'ft', default: '8', slider: { min: 5, max: 14, step: 0.5 } },
    { key: 'ceilL', label: 'Ceiling length (0 = none)', suffix: 'ft', default: '12', slider: { min: 0, max: 100, step: 1 } },
    { key: 'ceilW', label: 'Ceiling width (0 = none)', suffix: 'ft', default: '10', slider: { min: 0, max: 100, step: 1 } },
    { key: 'panel', label: 'Panel size', default: '4x8', options: [
      { label: '4 × 8 ft (32 ft²)', value: '4x8' },
      { label: '4 × 12 ft (48 ft²)', value: '4x12' },
    ]},
  ],
  outputs: [
    { key: 'sheets', label: 'Drywall sheets', highlight: true, sublabel: '10% waste included' },
    { key: 'totalArea', label: 'Board area' },
    { key: 'screws', label: 'Screws', sublabel: '≈300 screws per lb' },
    { key: 'mud', label: 'Joint compound' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tuiFromEntry(DrywallCalculatorL10n, locale, k, fb)
    const per = toNumStrict(v.perimeter), h = toNumStrict(v.height)
    if (!(per > 0) || !(h > 0)) {
      return {
        sheets: `⚠️ ${T('errDims', 'Enter valid perimeter and height')}`,
        totalArea: '—', screws: '—', mud: '—',
      }
    }
    const wall = per * h
    const cL = Math.max(0, toNum(v.ceilL)), cW = Math.max(0, toNum(v.ceilW))
    const ceiling = cL > 0 && cW > 0 ? cL * cW : 0
    const total = wall + ceiling
    const buy = total * 1.1 // 10% 损耗(切口/破损)
    const sheetArea = v.panel === '4x12' ? 48 : 32
    const sheets = Math.ceil(buy / sheetArea)
    const screwLb = Math.ceil(total / 250) // ≈1 螺丝/ft²,300 颗/lb
    const mudGal = total * 0.01 // 贴带 + 三道腻子
    return {
      sheets: `${fmtNum(sheets, 0)} × ${sheetArea === 48 ? '4×12' : '4×8'}`,
      totalArea: `${fmtNum(total, 0)} ft²`,
      screws: `${fmtNum(screwLb, 0)} lb`,
      mud: `${fmtNum(mudGal, 1)} gal (${Math.ceil(mudGal / 4.5)} × 4.5 gal)`,
    }
  },
  chart: { kind: 'compare', title: 'Sheet count by panel size' },
  compare: (v) => {
    const per = toNum(v.perimeter), h = toNum(v.height)
    if (!(per > 0) || !(h > 0)) return null
    const cL = Math.max(0, toNum(v.ceilL)), cW = Math.max(0, toNum(v.ceilW))
    const ceiling = cL > 0 && cW > 0 ? cL * cW : 0
    const buy = (per * h + ceiling) * 1.1
    return {
      rows: [
        { label: '4×8 panels', segments: [{ label: 'Sheets', value: Math.ceil(buy / 32), color: 'var(--chart-coral)' }] },
        { label: '4×12 panels', segments: [{ label: 'Sheets', value: Math.ceil(buy / 48), color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => `${fmtNum(Math.round(n), 0)}`,
    }
  },
  note: '🔨 On 8-ft walls, hanging 12-ft sheets horizontally cuts total joint length by a quarter. Screw spacing: 12″ on ceilings, 16″ on walls. Buy every sheet in one trip — finish batches differ visibly.',
})
