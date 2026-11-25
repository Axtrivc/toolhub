'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNumStrict } from '@/lib/format'
import { flooringCalculatorL10n } from '@/lib/i18n/tools-l10n/flooring-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'flooring-calculator': flooringCalculatorL10n })

// ───────────────────────────────────────────
// Flooring & Tile Calculator(地板/瓷砖用量)
// ───────────────────────────────────────────

/** 各铺材每箱覆盖面积(m²;ft² 按 ×10.7639 换算) */
const FLOOR_COVERAGE_M2: Record<string, number> = {
  tile: 1.44,
  hardwood: 2.23,
  vinyl: 2.59,
  marble: 1.5,
}

const M2_TO_FT2 = 10.7639

export const FlooringCalculatorClient = makeCalculatorClient({
  slug: 'flooring-calculator',
  l10n: flooringCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Living room 15×12 ft', values: { length: '15', width: '12', unit: 'ft', type: 'hardwood', boxPrice: '62' } },
    { label: 'Bathroom tile 8×6 ft', values: { length: '8', width: '6', unit: 'ft', type: 'tile', waste: '12', boxPrice: '18' } },
    { label: 'Open plan 6×4 m', values: { length: '6', width: '4', unit: 'm', type: 'vinyl', boxPrice: '42' } },
  ],
  inputs: [
    { key: 'length', label: 'Room length (L)', default: '12', slider: { min: 1, max: 100, step: 0.5 } },
    { key: 'width', label: 'Room width (W)', default: '10', slider: { min: 1, max: 100, step: 0.5 } },
    {
      key: 'unit',
      label: 'Measurement unit',
      default: 'ft',
      options: [
        { label: 'Feet (ft)', value: 'ft' },
        { label: 'Meters (m)', value: 'm' },
      ],
    },
    {
      key: 'type',
      label: 'Flooring type',
      default: 'tile',
      options: [
        { label: 'Ceramic tile', value: 'tile' },
        { label: 'Engineered hardwood', value: 'hardwood' },
        { label: 'Vinyl plank (LVP)', value: 'vinyl' },
        { label: 'Marble / stone', value: 'marble' },
      ],
    },
    { key: 'waste', label: 'Waste factor', suffix: '%', default: '10', slider: { min: 5, max: 15, step: 1 } },
    { key: 'boxPrice', label: 'Price per box', suffix: '$', default: '35', slider: { min: 1, max: 300, step: 1 } },
  ],
  outputs: [
    { key: 'boxes', label: 'Boxes needed', highlight: true },
    { key: 'area', label: 'Floor area' },
    { key: 'withWaste', label: 'Area with waste factor' },
    { key: 'coverage', label: 'Coverage per box' },
    { key: 'cost', label: 'Estimated material cost' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('flooring-calculator', locale, key, fb)
    const L = toNumStrict(v.length)
    const W = toNumStrict(v.width)
    const waste = toNumStrict(v.waste)
    const boxPrice = toNumStrict(v.boxPrice)
    const covM2 = FLOOR_COVERAGE_M2[v.type] ?? FLOOR_COVERAGE_M2.tile
    if ([L, W, waste, boxPrice].some((n) => Number.isNaN(n)) || !(L > 0) || !(W > 0) || waste < 0 || waste > 50 || boxPrice < 0) {
      return {
        boxes: `⚠️ ${T('errInvalid', 'Enter positive room dimensions, waste 0–50%, and a non-negative price')}`,
        area: '—', withWaste: '—', coverage: '—', cost: '—',
      }
    }
    // 输入面积按所选单位解释,统一换算出 m² 与 ft² 双口径
    const areaInput = L * W
    const areaM2 = v.unit === 'm' ? areaInput : areaInput / M2_TO_FT2
    const areaFt2 = v.unit === 'm' ? areaInput * M2_TO_FT2 : areaInput
    const withWasteM2 = areaM2 * (1 + waste / 100)
    const withWasteFt2 = areaFt2 * (1 + waste / 100)
    const covFt2 = covM2 * M2_TO_FT2
    const boxes = Math.ceil(withWasteM2 / covM2)
    const cost = boxes * boxPrice
    return {
      boxes: boxes === 1 ? `1 ${T('boxWord', 'box')}` : `${fmtNum(boxes, 0)} ${T('boxesWord', 'boxes')}`,
      area: `${fmtNum(areaFt2, 0)} ft² (${fmtNum(areaM2, 1)} m²)`,
      withWaste: `${fmtNum(withWasteFt2, 0)} ft² (${fmtNum(withWasteM2, 1)} m²)`,
      coverage: `${fmtNum(covFt2, 1)} ft² / box (${fmtNum(covM2, 2)} m²)`,
      cost: fmtUSD(cost, 0),
    }
  },
  chart: { kind: 'shape', shape: 'rectangle', title: 'Room Layout', dimKeys: ['length', 'width'] },
  note: '💡 Typical waste: 5–10% for straight-lay plank and tile, 10–15% for diagonal patterns, large-format tile, or small/irregular rooms. Boxes are always rounded up — an unopened spare box is cheap insurance for future repairs.',
})
