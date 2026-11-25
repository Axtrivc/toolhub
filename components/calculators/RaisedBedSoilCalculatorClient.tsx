'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { RaisedBedSoilCalculatorL10n } from '@/lib/i18n/tools-l10n/raised-bed-soil-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'raised-bed-soil-calculator': RaisedBedSoilCalculatorL10n })

// ── 菜床土方计算器 ──
export const RaisedBedSoilCalculatorClient = makeCalculatorClient({
  slug: 'raised-bed-soil-calculator',
  l10n: RaisedBedSoilCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'unit', label: 'Units', default: 'ft', options: [
      // 短标签:375px 分段控件每段 ~170px,括注 (imperial/metric) 会被截断
      { label: 'Feet & inches', value: 'ft' },
      { label: 'Meters & cm', value: 'm' },
    ]},
    // 后缀双单位:长宽 ft|m、深度 in|cm 随上方 Units 开关二选一 —— 深度单位与长宽不同,
    // 静态后缀至少让"米制下深度是 cm、长宽是 m"这一差异在输入框里可见
    { key: 'length', label: 'Bed length', suffix: 'ft / m', default: '8', slider: { min: 1, max: 40, step: 0.5 } },
    // min 0.5:公制阳台床(0.5 m 宽)能落在滑杆行程内,英制 6 in 窄槽也覆盖
    { key: 'width', label: 'Bed width', suffix: 'ft / m', default: '4', slider: { min: 0.5, max: 20, step: 0.5 } },
    { key: 'depth', label: 'Bed depth', suffix: 'in / cm', default: '12', slider: { min: 2, max: 48, step: 1 } },
  ],
  outputs: [
    { key: 'volume', label: 'Soil volume to fill', highlight: true },
    { key: 'bulkOrder', label: 'For bulk ordering' },
    { key: 'settled', label: 'After settling', sublabel: 'Fluffed soil compacts ~25%' },
    { key: 'melMix', label: "Mel's Mix (1:1:1)", sublabel: '⅓ compost · ⅓ coir · ⅓ vermiculite' },
    { key: 'budgetMix', label: 'Budget blend', sublabel: '50% topsoil · 30% compost · 20% coir' },
    { key: 'bags', label: 'Bagged soil' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('raised-bed-soil-calculator', locale, key, fb)
    const len = toNumStrict(v.length)
    const wid = toNumStrict(v.width)
    const dep = toNumStrict(v.depth)
    if (isNaN(len) || isNaN(wid) || isNaN(dep) || len <= 0 || wid <= 0 || dep <= 0) {
      return {
        volume: `⚠️ ${T('errPositive', 'Enter positive bed dimensions')}`,
        bulkOrder: '—', settled: '—', melMix: '—', budgetMix: '—', bags: '—',
      }
    }
    // 统一换算:ft³ 为枢纽(1 ft³ = 28.3168466 L)
    let ft3: number
    if (v.unit === 'm') ft3 = (len * wid * (dep / 100)) / 0.0283168466
    else ft3 = len * wid * (dep / 12)
    const m3 = ft3 * 0.0283168466
    const liters = m3 * 1000
    const yd3 = ft3 / 27
    const ft = (n: number, d = 1) => fmtNum(n, d)
    return {
      volume: v.unit === 'm'
        ? `${fmtNum(m3, 2)} m³ · ${fmtNum(liters, 0)} L`
        : `${ft(ft3)} ft³ · ${fmtNum(liters, 0)} L`,
      bulkOrder: `${fmtNum(yd3, 2)} yd³ · ${fmtNum(m3, 2)} m³`,
      settled: v.unit === 'm' ? `≈ ${fmtNum(m3 * 0.75, 2)} m³` : `≈ ${ft(ft3 * 0.75)} ft³`,
      melMix: v.unit === 'm'
        ? `${fmtNum(m3 / 3, 2)} m³ (${fmtNum(liters / 3, 0)} L) ${T('each', 'each')}`
        : `${ft(ft3 / 3)} ft³ (${fmtNum(liters / 3, 0)} L) ${T('each', 'each')}`,
      budgetMix: v.unit === 'm'
        ? `${fmtNum(m3 * 0.5, 2)} / ${fmtNum(m3 * 0.3, 2)} / ${fmtNum(m3 * 0.2, 2)} m³`
        : `${ft(ft3 * 0.5)} / ${ft(ft3 * 0.3)} / ${ft(ft3 * 0.2)} ft³`,
      bags: `${Math.ceil(liters / 30)} × 30 L`,
    }
  },
  sample: { unit: 'ft', length: '8', width: '4', depth: '12' },
  presets: [
    { label: 'Classic 4×8 bed', values: { unit: 'ft', length: '8', width: '4', depth: '12' } },
    { label: 'Shallow 2×6 herb bed', values: { unit: 'ft', length: '6', width: '2', depth: '8' } },
    { label: '1 × 0.5 m balcony', values: { unit: 'm', length: '1', width: '0.5', depth: '30' } },
  ],
  chart: { kind: 'compare', title: "Mel's Mix vs budget blend" },
  compare: (v) => {
    const len = toNum(v.length), wid = toNum(v.width), dep = toNum(v.depth)
    if (!(len > 0) || !(wid > 0) || !(dep > 0)) return null
    const ft3 = v.unit === 'm' ? (len * wid * (dep / 100)) / 0.0283168466 : len * wid * (dep / 12)
    return {
      rows: [
        { label: "Mel's Mix (1:1:1)", segments: [
          { label: 'Compost', value: ft3 / 3, color: 'var(--chart-teal)' },
          { label: 'Coir', value: ft3 / 3, color: 'var(--chart-tan)' },
          // 蛭石是本行末段:行尾白色总值标签压在它上面,深板岩灰
          // (#475569,含 0.92 不透明度合成后白字对比 ~6:1;原 #f59e0b 仅 ~2:1)
          { label: 'Vermiculite', value: ft3 / 3, color: '#475569' },
        ] },
        { label: 'Budget blend (50/30/20)', segments: [
          { label: 'Compost', value: ft3 * 0.3, color: 'var(--chart-teal)' },
          { label: 'Coir', value: ft3 * 0.2, color: 'var(--chart-tan)' },
          { label: 'Topsoil', value: ft3 * 0.5, color: 'var(--chart-ink)' },
        ] },
      ],
      formatTotal: (n) => `${fmtNum(n, 1)} ft³`,
    }
  },
  note: "🌱 Bagged soil is measured fluffed and settles 20-30% in the first season — the settled figure is what the bed really holds. Mel's Mix (Mel Bartholomew, Square Foot Gardening) drains superbly; the topsoil blend is cheaper but heavier and compacts faster.",
})
