'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { rectangleCalculatorL10n } from '@/lib/i18n/tools-l10n/rectangle-calculator'

// ── 矩形计算器 ──
export const RectangleCalculatorClient = makeCalculatorClient({
  slug: 'rectangle-calculator',
  l10n: rectangleCalculatorL10n,
  inputs: [
    { key: 'w', label: 'Width', default: '8', slider: { min: 1, max: 50, step: 0.5 } },
    { key: 'h', label: 'Height', default: '5', slider: { min: 1, max: 50, step: 0.5 } },
  ],
  outputs: [
    { key: 'area', label: 'Area', highlight: true },
    { key: 'perimeter', label: 'Perimeter' },
    { key: 'diagonal', label: 'Diagonal' },
  ],
  compute: (v) => {
    const w = toNum(v.w)
    const h = toNum(v.h)
    // 负宽高:面积/周长直接变负,对角线却看着正常,需在源头拦截
    if (w < 0 || h < 0) {
      return { area: '⚠️ Width and height cannot be negative', perimeter: '—', diagonal: '—' }
    }
    return {
      area: `${fmtNum(w * h, 4)} (w × h)`,
      perimeter: `${fmtNum(2 * (w + h), 4)} (2(w + h))`,
      diagonal: `${fmtNum(Math.sqrt(w * w + h * h), 4)} (√(w² + h²))`,
    }
  },
  chart: { kind: 'shape', shape: 'rectangle', dimKeys: ['w', 'h'], title: 'Shape preview' },
  note: '▭ Area = width × height. Diagonal uses the Pythagorean theorem.',
})
