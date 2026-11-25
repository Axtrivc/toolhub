'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { circleCalculatorL10n } from '@/lib/i18n/tools-l10n/circle-calculator'

// ── 几何计算器(圆)──
export const CircleCalculatorClient = makeCalculatorClient({
  slug: 'circle-calculator',
  l10n: circleCalculatorL10n,
  inputs: [{ key: 'r', label: 'Radius', suffix: 'r', default: '5', slider: { min: 1, max: 50, step: 0.5 } }],
  outputs: [
    { key: 'area', label: 'Area', highlight: true },
    { key: 'circumference', label: 'Circumference' },
    { key: 'diameter', label: 'Diameter' },
  ],
  compute: (v) => {
    const r = toNum(v.r)
    // 负半径无几何意义:r² 会把输入错误伪装成看似正常的正面积
    if (r < 0) {
      return { area: '⚠️ Radius cannot be negative', circumference: '—', diameter: '—' }
    }
    return {
      area: `${fmtNum(Math.PI * r * r, 4)} (π r²)`,
      circumference: `${fmtNum(2 * Math.PI * r, 4)} (2π r)`,
      diameter: `${fmtNum(2 * r, 4)}`,
    }
  },
  chart: { kind: 'shape', shape: 'circle', dimKeys: ['r'], title: 'Shape preview' },
  note: '⭕ Area = π r². Circumference = 2 π r. Diameter = 2 r.',
})
