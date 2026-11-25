'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { BtuCalculatorL10n } from '@/lib/i18n/tools-l10n/btu-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'btu-calculator': BtuCalculatorL10n })

// ── 空调 BTU 计算器 ──
export const BtuCalculatorClient = makeCalculatorClient({
  slug: 'btu-calculator',
  l10n: BtuCalculatorL10n,
  inputs: [
    { key: 'area', label: 'Room area', suffix: 'sq ft', default: '350', slider: { min: 50, max: 2000, step: 10 } },
    { key: 'ceiling', label: 'Ceiling height', suffix: 'ft', default: '8', slider: { min: 6, max: 16, step: 0.5 } },
    { key: 'sun', label: 'Sun exposure', default: 'average', options: [
      // 短标签:375px 分段控件每段文字空间仅 ~90px,带百分号必截断;±10% 细节在 FAQ/note
      { label: 'Shaded', value: 'shaded' },
      { label: 'Average', value: 'average' },
      { label: 'Sunny', value: 'sunny' },
    ]},
    { key: 'topFloor', label: 'Top floor / attic above', default: 'no', options: [
      { label: 'No', value: 'no' },
      { label: 'Yes (+10%)', value: 'yes' },
    ]},
    { key: 'occupants', label: 'People in room', default: '2', slider: { min: 1, max: 10, step: 1 } },
    { key: 'kitchen', label: 'Is it a kitchen?', default: 'no', options: [
      { label: 'No', value: 'no' },
      { label: 'Yes (+4,000 BTU)', value: 'yes' },
    ]},
  ],
  outputs: [
    { key: 'btu', label: 'Cooling capacity needed', highlight: true },
    { key: 'tons', label: 'Size in tons', sublabel: '12,000 BTU per ton' },
    { key: 'kw', label: 'Cooling power' },
    { key: 'sizing', label: 'Sizing check' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('btu-calculator', locale, key, fb)
    const area = toNumStrict(v.area)
    const ceiling = toNumStrict(v.ceiling)
    const occupants = toNum(v.occupants)
    if (isNaN(area) || isNaN(ceiling) || area < 50 || area > 2000 || ceiling < 6 || ceiling > 16) {
      return {
        btu: `⚠️ ${T('errInvalid', 'Enter a valid area (50-2,000 sq ft) and ceiling (6-16 ft)')}`,
        tons: '—', kw: '—', sizing: '—',
      }
    }
    const sunAdj = v.sun === 'shaded' ? -0.1 : v.sun === 'sunny' ? 0.1 : 0
    const floorAdj = v.topFloor === 'yes' ? 0.1 : 0
    const areaOnly = area * 20
    const total =
      areaOnly * (ceiling / 8) * (1 + sunAdj + floorAdj) +
      600 * Math.max(0, occupants - 2) +
      (v.kitchen === 'yes' ? 4000 : 0)
    // 结果取整到 500 BTU(市售窗机/小分流的常见步进)
    const rounded = Math.max(0, Math.round(total / 500) * 500)
    const ratio = rounded / areaOnly
    const sizing =
      ratio > 1.3 ? `⚠️ ${T('sizing.up', 'Corrections add a lot — fix insulation or shade before buying a bigger unit')}`
      : ratio < 0.85 ? `✅ ${T('sizing.down', 'Corrections trim the load — a smaller unit avoids short-cycling')}`
      : T('sizing.right', 'Right-sized: oversizing cools fast but never dehumidifies')
    return {
      btu: `${rounded.toLocaleString('en-US')} BTU/hr`,
      tons: `${fmtNum(rounded / 12000, 2)} tons`,
      kw: `${fmtNum(rounded * 0.000293071, 1)} kW`,
      sizing,
    }
  },
  sample: { area: '350', ceiling: '9', sun: 'sunny', topFloor: 'yes', occupants: '3', kitchen: 'no' },
  presets: [
    { label: 'Sunny south bedroom', values: { area: '140', ceiling: '8', sun: 'sunny', topFloor: 'no', occupants: '2', kitchen: 'no' } },
    { label: 'Shaded north office', values: { area: '180', ceiling: '9', sun: 'shaded', topFloor: 'no', occupants: '1', kitchen: 'no' } },
    { label: 'Top-floor studio', values: { area: '550', ceiling: '10', sun: 'sunny', topFloor: 'yes', occupants: '3', kitchen: 'yes' } },
  ],
  chart: { kind: 'compare', title: 'Base load vs your corrections' },
  compare: (v) => {
    const area = toNum(v.area), ceiling = toNum(v.ceiling)
    if (!(area >= 50) || area > 2000 || !(ceiling >= 6) || ceiling > 16) return null
    const sunAdj = v.sun === 'shaded' ? -0.1 : v.sun === 'sunny' ? 0.1 : 0
    const floorAdj = v.topFloor === 'yes' ? 0.1 : 0
    const total =
      area * 20 * (ceiling / 8) * (1 + sunAdj + floorAdj) +
      600 * Math.max(0, toNum(v.occupants) - 2) +
      (v.kitchen === 'yes' ? 4000 : 0)
    return {
      rows: [
        { label: 'Area only (20 BTU/ft²)', segments: [{ label: 'Cooling load', value: area * 20, color: 'var(--chart-muted)' }] },
        { label: 'With your corrections', segments: [{ label: 'Cooling load', value: Math.round(total / 500) * 500, color: 'var(--chart-coral)' }] },
      ],
      formatTotal: (n) => `${Math.round(n).toLocaleString('en-US')} BTU`,
    }
  },
  note: '📏 Rule of thumb: 20 BTU per sq ft at 8 ft ceilings. An oversized unit short-cycles — it cools the air fast but never runs long enough to dehumidify, so do not round a small room up to the next size.',
})
