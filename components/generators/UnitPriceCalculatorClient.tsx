'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { unitPriceCalculatorL10n } from '@/lib/i18n/tools-l10n/unit-price-calculator'
import { fmtUSDValue } from './batchGenerators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'unit-price-calculator': unitPriceCalculatorL10n })

// ── 单价比较器 ──
// 量纲家族:重量/体积/件数互不可比;只有同家族才折算到基准单位(g / ml / ct)比单价
const UNIT_FAMILY: Record<string, string> = {
  mg: 'weight', g: 'weight', kg: 'weight', oz: 'weight', lb: 'weight',
  ml: 'volume', l: 'volume',
  ct: 'count',
}

const UNIT_TO_BASE: Record<string, number> = {
  mg: 0.001, g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237,
  ml: 1, l: 1000,
  ct: 1,
}

export const UnitPriceCalculatorClient = makeCalculatorClient({
  slug: 'unit-price-calculator',
  l10n: unitPriceCalculatorL10n,
  inputGroups: [
    { title: 'Option 1', keys: ['price1', 'size1', 'unit1'] },
    { title: 'Option 2', keys: ['price2', 'size2', 'unit2'] },
  ],
  inputs: [
    { key: 'price1', label: 'Price 1', suffix: '$', default: '12.99', slider: { min: 0.5, max: 200, step: 0.5 } },
    { key: 'size1', label: 'Size 1', default: '500', slider: { min: 1, max: 5000, step: 5 } },
    { key: 'unit1', label: 'Unit 1', default: 'g', options: [
      { label: 'grams (g)', value: 'g' }, { label: 'milligrams (mg)', value: 'mg' },
      { label: 'kilograms (kg)', value: 'kg' }, { label: 'ounces (oz)', value: 'oz' },
      { label: 'pounds (lb)', value: 'lb' }, { label: 'ml', value: 'ml' },
      { label: 'liters (l)', value: 'l' }, { label: 'count (items)', value: 'ct' },
    ]},
    { key: 'price2', label: 'Price 2', suffix: '$', default: '19.99', slider: { min: 0.5, max: 200, step: 0.5 } },
    { key: 'size2', label: 'Size 2', default: '750', slider: { min: 1, max: 5000, step: 5 } },
    { key: 'unit2', label: 'Unit 2', default: 'g', options: [
      { label: 'grams (g)', value: 'g' }, { label: 'milligrams (mg)', value: 'mg' },
      { label: 'kilograms (kg)', value: 'kg' }, { label: 'ounces (oz)', value: 'oz' },
      { label: 'pounds (lb)', value: 'lb' }, { label: 'ml', value: 'ml' },
      { label: 'liters (l)', value: 'l' }, { label: 'count (items)', value: 'ct' },
    ]},
  ],
  outputs: [
    { key: 'unit1price', label: 'Option 1 unit price' },
    { key: 'unit2price', label: 'Option 2 unit price' },
    { key: 'winner', label: 'Better deal', highlight: true },
  ],
  outputsForValues: (v) => {
    const fam1 = UNIT_FAMILY[v.unit1] ?? v.unit1
    const fam2 = UNIT_FAMILY[v.unit2] ?? v.unit2
    const base1 = fam1 === 'weight' ? 'kg' : fam1 === 'volume' ? 'L' : 'ct'
    const base2 = fam2 === 'weight' ? 'kg' : fam2 === 'volume' ? 'L' : 'ct'
    return [
      { key: 'unit1price', label: 'Option 1 unit price', sublabel: `Entered: $${v.price1} for ${v.size1} ${v.unit1} · per ${base1}` },
      { key: 'unit2price', label: 'Option 2 unit price', sublabel: `Entered: $${v.price2} for ${v.size2} ${v.unit2} · per ${base2}` },
      { key: 'winner', label: 'Better deal', highlight: true },
    ]
  },
  compute: (v, locale) => {
    const p1 = toNum(v.price1), s1 = toNum(v.size1)
    const p2 = toNum(v.price2), s2 = toNum(v.size2)
    if (p1 < 0 || p2 < 0) {
      return { unit1price: `⚠️ ${tui('unit-price-calculator', locale, 'errNonNegative', 'Prices cannot be negative')}`, unit2price: '—', winner: '—' }
    }
    if (s1 <= 0 || s2 <= 0) return { unit1price: '—', unit2price: '—', winner: '—' }
    // 跨单位比较统一折算到同一基准单位:weight→g, volume→ml, count→ct
    const fam1 = UNIT_FAMILY[v.unit1] ?? v.unit1
    const fam2 = UNIT_FAMILY[v.unit2] ?? v.unit2
    const base1 = fam1 === 'weight' ? 'kg' : fam1 === 'volume' ? 'L' : 'ct'
    const base2 = fam2 === 'weight' ? 'kg' : fam2 === 'volume' ? 'L' : 'ct'
    const scale1 = fam1 === 'count' ? 1 : 1000
    const scale2 = fam2 === 'count' ? 1 : 1000
    const perBase1 = (p1 / s1) * scale1 / (UNIT_TO_BASE[v.unit1] ?? 1)
    const perBase2 = (p2 / s2) * scale2 / (UNIT_TO_BASE[v.unit2] ?? 1)
    let winner = '—'
    if (fam1 === fam2) {
      winner = perBase1 <= perBase2 ? 'Option 1' : 'Option 2'
    } else {
      winner = tui('unit-price-calculator', locale, 'winnerCrossFamily', 'Different units — cannot compare')
    }
    // 小于 $0.1 固定 4 位小数,避免相近单价都四舍五入成同一两位数
    const fmtUnitPrice = (u: number) => (u > 0 && u < 0.01 ? `${u.toFixed(4)}` : fmtUSDValue(u))
    return {
      unit1price: `${fmtUnitPrice(perBase1)} / ${base1}`,
      unit2price: `${fmtUnitPrice(perBase2)} / ${base2}`,
      winner,
    }
  },
  chart: { kind: 'compare', title: 'Unit price showdown' },
  compare: (v) => {
    const p1 = toNum(v.price1), s1 = toNum(v.size1), p2 = toNum(v.price2), s2 = toNum(v.size2)
    if (!(p1 >= 0) || !(s1 > 0) || !(p2 >= 0) || !(s2 > 0)) return null
    const fam1 = UNIT_FAMILY[v.unit1] ?? v.unit1
    const fam2 = UNIT_FAMILY[v.unit2] ?? v.unit2
    if (fam1 !== fam2) return null
    const scale = fam1 === 'count' ? 1 : 1000
    const u1 = (p1 / s1) * scale / (UNIT_TO_BASE[v.unit1] ?? 1)
    const u2 = (p2 / s2) * scale / (UNIT_TO_BASE[v.unit2] ?? 1)
    const baseUnit = fam1 === 'weight' ? 'kg' : fam1 === 'volume' ? 'L' : 'ct'
    return {
      rows: [
        { label: 'Option 1', segments: [{ label: 'Per ' + baseUnit, value: u1, color: u1 <= u2 ? 'var(--chart-teal)' : 'var(--chart-coral)' }] },
        { label: 'Option 2', segments: [{ label: 'Per ' + baseUnit, value: u2, color: u2 < u1 ? 'var(--chart-teal)' : 'var(--chart-coral)' }] },
      ],
      formatTotal: (n) => (n > 0 && n < 0.01 ? `${n.toFixed(4)}` : `${n.toFixed(2)}`),
    }
  },
  note: '🛒 Each option shows its price normalized to the same base unit per family (kg, L, or count), so $/kg and $/oz compare directly on one scale.',
})
