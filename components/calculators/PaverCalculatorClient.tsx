'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { PaverCalculatorL10n } from '@/lib/i18n/tools-l10n/paver-calculator'

// ─────────────────────────────────────────────────────────────
// Paver Calculator(铺路石:面积 → 块数 + 碎石基料 + 铺沙)
// 每平方英尺块数:4×8=4.5 6×6=4 8×8=2.25 12×12=1;铺沙固定 1″
// ─────────────────────────────────────────────────────────────
export const PaverCalculatorClient = makeCalculatorClient({
  slug: 'paver-calculator',
  l10n: PaverCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Patio 16×12', values: { length: '16', width: '12', paver: '4x8', base: '4' } },
    { label: 'Walkway 3×20', values: { length: '20', width: '3', paver: '6x6', base: '4' } },
    { label: 'Driveway 24×20 @ 6″ base', values: { length: '24', width: '20', paver: '8x8', base: '6' } },
  ],
  inputs: [
    { key: 'length', label: 'Area length', suffix: 'ft', default: '16', slider: { min: 1, max: 200, step: 0.5 } },
    { key: 'width', label: 'Area width', suffix: 'ft', default: '12', slider: { min: 1, max: 200, step: 0.5 } },
    { key: 'paver', label: 'Paver size', default: '4x8', options: [
      // 短标签:4 段分段控件 375px 下每段约 70px,每 ft² 用量放 note
      { label: '4×8', value: '4x8' },
      { label: '6×6', value: '6x6' },
      { label: '8×8', value: '8x8' },
      { label: '12×12', value: '12x12' },
    ]},
    { key: 'base', label: 'Crushed base depth', suffix: 'in', default: '4', slider: { min: 2, max: 12, step: 1 } },
    { key: 'waste', label: 'Waste margin', suffix: '%', default: '10', slider: { min: 5, max: 20, step: 1 } },
  ],
  outputs: [
    { key: 'pavers', label: 'Pavers to buy', highlight: true, sublabel: 'Waste included' },
    { key: 'area', label: 'Patio area' },
    { key: 'gravelYd', label: 'Crushed base' },
    { key: 'sandYd', label: 'Bedding sand (1″)' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tuiFromEntry(PaverCalculatorL10n, locale, k, fb)
    const l = toNumStrict(v.length), w = toNumStrict(v.width)
    if (!(l > 0) || !(w > 0)) {
      return {
        pavers: `⚠️ ${T('errDims', 'Enter valid area dimensions')}`,
        area: '—', gravelYd: '—', sandYd: '—',
      }
    }
    const perSqFt = v.paver === '6x6' ? 4 : v.paver === '8x8' ? 2.25 : v.paver === '12x12' ? 1 : 4.5
    const waste = Math.min(Math.max(toNum(v.waste), 0), 50)
    const base = Math.max(1, toNum(v.base))
    const area = l * w
    const pavers = Math.ceil(area * perSqFt * (1 + waste / 100))
    const gravelCf = area * (base / 12)
    const sandCf = area * (1 / 12)
    return {
      pavers: fmtNum(pavers, 0),
      area: `${fmtNum(area, 0)} ft²`,
      gravelYd: `${fmtNum(gravelCf / 27, 2)} yd³`,
      sandYd: `${fmtNum(sandCf / 27, 2)} yd³`,
    }
  },
  chart: {
    title: 'Base build-up volume',
    centerLabel: 'Base layers',
    slices: [
      { valueKey: 'gravelYd', label: 'Crushed base', color: 'var(--chart-coral)' },
      { valueKey: 'sandYd', label: 'Bedding sand', color: 'var(--chart-amber)' },
    ],
  },
  note: '🧱 Coverage runs 4.5 pieces per ft² for 4×8, 4 for 6×6, 2.25 for 8×8 and 1 for 12×12. Base depth follows traffic: 4″ for patios and paths, 6-12″ under driveways. Bedding sand stays at 1″ — thicker sand beds creep, rut, and wreck the surface.',
})
