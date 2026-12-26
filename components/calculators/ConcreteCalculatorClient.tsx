'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { ConcreteCalculatorL10n } from '@/lib/i18n/tools-l10n/concrete-calculator'

// ─────────────────────────────────────────────────────────────
// Concrete Calculator(混凝土:板/柱/台阶 → 体积 + 袋数)
// 袋装产量惯例:80 lb ≈ 0.60 ft³,60 lb ≈ 0.45 ft³,40 lb ≈ 0.30 ft³
// ─────────────────────────────────────────────────────────────
export const ConcreteCalculatorClient = makeCalculatorClient({
  slug: 'concrete-calculator',
  l10n: ConcreteCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Patio slab 10×10', values: { shape: 'slab', length: '10', width: '10', thickness: '4', waste: '10' } },
    { label: 'Deck footings 12″×6', values: { shape: 'column', diameter: '12', height: '3', quantity: '6', waste: '10' } },
    { label: 'Entry steps 4 risers', values: { shape: 'steps', width: '5', run: '11', rise: '7', stepCount: '4', waste: '10' } },
  ],
  inputs: [
    { key: 'shape', label: 'Shape', default: 'slab', options: [
      { label: 'Slab / pad', value: 'slab' },
      { label: 'Round column', value: 'column' },
      { label: 'Steps', value: 'steps' },
    ]},
    { key: 'length', label: 'Length', suffix: 'ft', default: '10', visibleIf: (v) => v.shape === 'slab', slider: { min: 1, max: 120, step: 0.5 } },
    { key: 'width', label: 'Width', suffix: 'ft', default: '8', visibleIf: (v) => v.shape === 'slab' || v.shape === 'steps', slider: { min: 1, max: 120, step: 0.5 } },
    { key: 'thickness', label: 'Thickness', suffix: 'in', default: '4', visibleIf: (v) => v.shape === 'slab', slider: { min: 1, max: 24, step: 0.5 } },
    { key: 'diameter', label: 'Column diameter', suffix: 'in', default: '12', visibleIf: (v) => v.shape === 'column', slider: { min: 4, max: 60, step: 1 } },
    { key: 'height', label: 'Column height', suffix: 'ft', default: '3', visibleIf: (v) => v.shape === 'column', slider: { min: 0.5, max: 20, step: 0.5 } },
    { key: 'quantity', label: 'Columns', default: '1', visibleIf: (v) => v.shape === 'column', slider: { min: 1, max: 60, step: 1 } },
    { key: 'run', label: 'Step tread run', suffix: 'in', default: '11', visibleIf: (v) => v.shape === 'steps', slider: { min: 6, max: 18, step: 0.5 } },
    { key: 'rise', label: 'Step rise', suffix: 'in', default: '7', visibleIf: (v) => v.shape === 'steps', slider: { min: 4, max: 12, step: 0.5 } },
    { key: 'stepCount', label: 'Number of steps', default: '4', visibleIf: (v) => v.shape === 'steps', slider: { min: 1, max: 24, step: 1 } },
    { key: 'waste', label: 'Waste margin', suffix: '%', default: '10', slider: { min: 0, max: 25, step: 1 } },
  ],
  outputs: [
    { key: 'buyYd', label: 'Concrete to order', highlight: true, sublabel: 'Waste margin included' },
    { key: 'volFt', label: 'Exact volume' },
    { key: 'bags80', label: '80 lb bags', sublabel: 'Yields 0.60 ft³ each' },
    { key: 'bags60', label: '60 lb bags', sublabel: 'Yields 0.45 ft³ each' },
    { key: 'bags40', label: '40 lb bags', sublabel: 'Yields 0.30 ft³ each' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tuiFromEntry(ConcreteCalculatorL10n, locale, k, fb)
    const waste = Math.min(Math.max(toNum(v.waste), 0), 50)
    let ft3 = 0
    let ok = true
    if (v.shape === 'column') {
      const d = toNumStrict(v.diameter), h = toNumStrict(v.height)
      const q = Math.max(1, Math.round(toNum(v.quantity)))
      if (!(d > 0) || !(h > 0)) ok = false
      else ft3 = Math.PI * (d / 24) ** 2 * h * q // d 英寸 → 半径英尺 = d/24
    } else if (v.shape === 'steps') {
      const run = toNumStrict(v.run), rise = toNumStrict(v.rise), w = toNumStrict(v.width)
      const n = Math.max(1, Math.round(toNum(v.stepCount)))
      if (!(run > 0) || !(rise > 0) || !(w > 0) || n < 1) ok = false
      // 实心台阶(含下方填实部分):第 k 级截面积为 (n - k + 1) × run × rise 之和
      // volumeCuIn = widthIn × runIn × riseIn × (n × (n + 1) / 2),÷1728 → ft³
      else {
        const widthIn = w * 12
        ft3 = (widthIn * run * rise * ((n * (n + 1)) / 2)) / 1728
      }
    } else {
      const l = toNumStrict(v.length), w = toNumStrict(v.width), t = toNumStrict(v.thickness)
      if (!(l > 0) || !(w > 0) || !(t > 0)) ok = false
      else ft3 = l * w * (t / 12)
    }
    if (!ok) {
      return {
        buyYd: `⚠️ ${T('errDims', 'Enter valid dimensions for the selected shape')}`,
        volFt: '—', bags80: '—', bags60: '—', bags40: '—',
      }
    }
    const withWaste = ft3 * (1 + waste / 100)
    return {
      buyYd: `${fmtNum(withWaste / 27, 2)} yd³`,
      volFt: `${fmtNum(ft3, 2)} ft³`,
      bags80: fmtNum(Math.ceil(withWaste / 0.6), 0),
      bags60: fmtNum(Math.ceil(withWaste / 0.45), 0),
      bags40: fmtNum(Math.ceil(withWaste / 0.3), 0),
    }
  },
  chart: { kind: 'compare', title: 'Exact volume vs order volume' },
  compare: (v) => {
    const waste = Math.min(Math.max(toNum(v.waste), 0), 50)
    let ft3 = 0
    if (v.shape === 'column') {
      const d = toNum(v.diameter), h = toNum(v.height), q = Math.max(1, Math.round(toNum(v.quantity)))
      if (!(d > 0) || !(h > 0)) return null
      ft3 = Math.PI * (d / 24) ** 2 * h * q
    } else if (v.shape === 'steps') {
      const run = toNum(v.run), rise = toNum(v.rise), w = toNum(v.width), n = Math.max(1, Math.round(toNum(v.stepCount)))
      if (!(run > 0) || !(rise > 0) || !(w > 0)) return null
      ft3 = ((w * 12) * run * rise * ((n * (n + 1)) / 2)) / 1728
    } else {
      const l = toNum(v.length), w = toNum(v.width), t = toNum(v.thickness)
      if (!(l > 0) || !(w > 0) || !(t > 0)) return null
      ft3 = l * w * (t / 12)
    }
    return {
      rows: [
        { label: 'Exact need', segments: [{ label: 'Volume', value: ft3 / 27, color: 'var(--chart-coral)' }] },
        { label: 'Order (with waste)', segments: [{ label: 'Volume', value: (ft3 * (1 + waste / 100)) / 27, color: 'var(--chart-amber)' }] },
      ],
      formatTotal: (n) => `${fmtNum(n, 2)} yd³`,
    }
  },
  note: '🧱 At 4 inches thick, one cubic yard covers 81 ft². Past about a full yard (≈45 eighty-lb bags) order ready-mix by the truck — hand-mixing 20+ bags is a day of its own.',
})
