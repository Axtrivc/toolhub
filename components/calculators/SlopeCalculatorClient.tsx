'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { SlopeCalculatorL10n } from '@/lib/i18n/tools-l10n/slope-calculator'
import { f, minus } from './batch31Calculators.shared'

// ── 斜率计算器 ──
export const SlopeCalculatorClient = makeCalculatorClient({
  slug: 'slope-calculator',
  l10n: SlopeCalculatorL10n,
  sample: { x1: '1', y1: '2', x2: '4', y2: '8' },
  urlState: true,
  inputs: [
    { key: 'x1', label: 'x₁', default: '1', slider: { min: -10, max: 10, step: 0.5 } },
    { key: 'y1', label: 'y₁', default: '2', slider: { min: -10, max: 10, step: 0.5 } },
    { key: 'x2', label: 'x₂', default: '4', slider: { min: -10, max: 10, step: 0.5 } },
    { key: 'y2', label: 'y₂', default: '8', slider: { min: -10, max: 10, step: 0.5 } },
  ],
  outputs: [
    { key: 'slope', label: 'Slope m', highlight: true },
    { key: 'intercept', label: 'Y-intercept b' },
    { key: 'angle', label: 'Inclination angle' },
    { key: 'equation', label: 'Line equation' },
    { key: 'perp', label: 'Perpendicular slope' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(SlopeCalculatorL10n, locale, k, fb)
    const x1 = toNumStrict(v.x1), y1 = toNumStrict(v.y1), x2 = toNumStrict(v.x2), y2 = toNumStrict(v.y2)
    const blank = { intercept: '—', angle: '—', equation: '—', perp: '—' }
    if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2)) {
      return { slope: `⚠️ ${L('errNumeric', 'Enter numbers for both points')}`, ...blank }
    }
    if (x1 === x2 && y1 === y2) {
      return { slope: `⚠️ ${L('errSamePoint', 'The two points are identical — slope is undefined')}`, ...blank }
    }
    if (x1 === x2) {
      return {
        slope: L('undefined', 'undefined (vertical line)'),
        intercept: '—',
        angle: '90°',
        equation: `x = ${f(x1)}`,
        perp: `0 (${L('horizontal', 'horizontal')})`,
      }
    }
    const m = (y2 - y1) / (x2 - x1)
    const b = y1 - m * x1
    const angle = (Math.atan(m) * 180) / Math.PI
    // 方程串是数学排版:负号统一 U+2212,项间留空格(此前 "y = -2x+ 3" 既挤又混用两种负号)
    const mTerm = m === 1 ? 'x' : m === -1 ? '−x' : m === 0 ? '' : `${minus(m)}x`
    const bTerm = m === 0 ? minus(b) : b >= 0 ? `+ ${f(b)}` : `− ${f(Math.abs(b))}`
    return {
      slope: f(m),
      intercept: f(b),
      angle: `${f(angle, 2)}°`,
      equation: m === 0 ? `y = ${minus(b)}` : `y = ${mTerm} ${bTerm}`,
      perp: m === 0 ? L('perpVertical', 'undefined (vertical line)') : f(-1 / m),
    }
  },
  chart: { kind: 'series', title: 'The line through your two points' },
  series: (v) => {
    const x1 = toNum(v.x1), y1 = toNum(v.y1), x2 = toNum(v.x2), y2 = toNum(v.y2)
    if (x1 === x2) return null
    const m = (y2 - y1) / (x2 - x1)
    const b = y1 - m * x1
    const lo = Math.min(x1, x2) - 2, hi = Math.max(x1, x2) + 2
    const xs = Array.from({ length: 9 }, (_, i) => lo + ((hi - lo) * i) / 8)
    return {
      xLabels: xs.map((x) => f(x, 1)),
      lines: [
        { key: 'line', label: 'y = mx + b', color: 'var(--chart-coral)', points: xs.map((x) => m * x + b), area: true },
        { key: 'zero', label: 'y = 0', color: 'var(--chart-muted)', points: xs.map(() => 0), dashed: true },
      ],
    }
  },
  presets: [
    { label: 'Gentle grade: (0, 0) → (100, 8)', values: { x1: '0', y1: '0', x2: '100', y2: '8' } },
    { label: 'Downhill: (2, 7) → (6, 3)', values: { x1: '2', y1: '7', x2: '6', y2: '3' } },
    { label: 'Steep 45°: (0, 0) → (5, 5)', values: { x1: '0', y1: '0', x2: '5', y2: '5' } },
  ],
  note: '📏 m = (y₂ − y₁)/(x₂ − x₁) is rise over run; b = y₁ − m·x₁ anchors the line. Parallel lines share m; perpendicular lines multiply to −1 (m⊥ = −1/m). A vertical segment has undefined slope, a horizontal one m = 0.',
})
