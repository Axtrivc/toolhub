'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { PoolVolumeCalculatorL10n } from '@/lib/i18n/tools-l10n/pool-volume-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'pool-volume-calculator': PoolVolumeCalculatorL10n })

// ── 泳池水量计算器 ──
export const PoolVolumeCalculatorClient = makeCalculatorClient({
  slug: 'pool-volume-calculator',
  l10n: PoolVolumeCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'shape', label: 'Pool shape', default: 'rect', options: [
      // 短标签:375px 分段控件放不下括注;"长=直径"已由 Length 字段标签表达
      { label: 'Rectangle', value: 'rect' },
      { label: 'Round', value: 'round' },
      { label: 'Kidney', value: 'kidney' },
    ]},
    { key: 'length', label: 'Length / diameter', suffix: 'ft', default: '32', slider: { min: 4, max: 80, step: 0.5 } },
    { key: 'width', label: 'Width (width A for kidney)', suffix: 'ft', default: '16', visibleIf: (v) => v.shape !== 'round', slider: { min: 4, max: 50, step: 0.5 } },
    { key: 'width2', label: 'Kidney width B', suffix: 'ft', default: '10', visibleIf: (v) => v.shape === 'kidney', slider: { min: 0, max: 50, step: 0.5 } },
    { key: 'depth', label: 'Average depth', suffix: 'ft', default: '5', slider: { min: 2, max: 14, step: 0.5 } },
    { key: 'flow', label: 'Pump flow rate', suffix: 'GPM', default: '60', slider: { min: 10, max: 250, step: 5 } },
  ],
  outputs: [
    { key: 'gallons', label: 'Pool volume', highlight: true },
    { key: 'liters', label: 'In liters' },
    { key: 'turnover', label: 'One full turnover', sublabel: 'Whole volume through the filter' },
    { key: 'perDay', label: 'Turnovers per day' },
  ],
  compute: (v, locale) => {
    const len = toNumStrict(v.length)
    const wid = toNumStrict(v.width)
    const wid2 = Math.max(0, toNum(v.width2))
    const depth = toNumStrict(v.depth)
    const flow = toNum(v.flow)
    if (isNaN(len) || isNaN(wid) || isNaN(depth) || len <= 0 || wid <= 0 || depth <= 0) {
      return {
        gallons: `⚠️ ${tui('pool-volume-calculator', locale, 'errPositive', 'Enter positive dimensions and depth')}`,
        liters: '—', turnover: '—', perDay: '—',
      }
    }
    let ft3: number
    if (v.shape === 'round') ft3 = Math.PI * (len / 2) ** 2 * depth
    else if (v.shape === 'kidney') ft3 = 0.45 * (wid + wid2) * len * depth
    else ft3 = len * wid * depth
    const gal = ft3 * 7.4805195
    const l = ft3 * 28.3168466
    if (flow <= 0) {
      return {
        gallons: `${Math.round(gal).toLocaleString('en-US')} gal`,
        liters: `${Math.round(l).toLocaleString('en-US')} L`,
        turnover: '—',
        perDay: '—',
      }
    }
    const minutes = gal / flow
    return {
      gallons: `${Math.round(gal).toLocaleString('en-US')} gal`,
      liters: `${Math.round(l).toLocaleString('en-US')} L`,
      turnover: `${fmtNum(minutes / 60, 1)} h`,
      perDay: `${fmtNum((24 * 60) / minutes, 1)}×`,
    }
  },
  sample: { shape: 'rect', length: '32', width: '16', width2: '10', depth: '5', flow: '60' },
  presets: [
    { label: '16×32 in-ground', values: { shape: 'rect', length: '32', width: '16', depth: '5', flow: '60' } },
    { label: '24 ft round above-ground', values: { shape: 'round', length: '24', width: '12', depth: '4', flow: '40' } },
    { label: 'Kidney freeform', values: { shape: 'kidney', length: '30', width: '14', width2: '10', depth: '5.5', flow: '55' } },
  ],
  note: '🏊 Average depth on a sloped floor ≈ (shallow end + deep end) ÷ 2; 1 ft³ = 7.48 gal. Residential guidance turns the full volume over every 8-12 hours. Circulation sizing only — this is not water-chemistry dosing advice.',
})
