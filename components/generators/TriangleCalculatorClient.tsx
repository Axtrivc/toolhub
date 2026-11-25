'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { triangleCalculatorL10n } from '@/lib/i18n/tools-l10n/triangle-calculator'

// ── 几何计算器(三角形 - 勾股定理)──
export const TriangleCalculatorClient = makeCalculatorClient({
  slug: 'triangle-calculator',
  l10n: triangleCalculatorL10n,
  inputs: [
    { key: 'a', label: 'Side a', default: '3', slider: { min: 1, max: 50, step: 0.5 } },
    { key: 'b', label: 'Side b', default: '4', slider: { min: 1, max: 50, step: 0.5 } },
  ],
  outputs: [
    { key: 'c', label: 'Hypotenuse (c)', highlight: true },
    { key: 'area', label: 'Area' },
    { key: 'perimeter', label: 'Perimeter' },
  ],
  compute: (v) => {
    const a = toNum(v.a)
    const b = toNum(v.b)
    // 负边长与圆的负半径同理:a²/b² 会把负号伪装掉,c 看似正常而面积变负
    if (a < 0 || b < 0) {
      return { c: '⚠️ Side lengths cannot be negative', area: '—', perimeter: '—' }
    }
    const c = Math.sqrt(a * a + b * b)
    return {
      c: `${fmtNum(c, 4)} (√(a² + b²))`,
      area: `${fmtNum((a * b) / 2, 4)}`,
      perimeter: `${fmtNum(a + b + c, 4)}`,
    }
  },
  chart: { kind: 'shape', shape: 'triangle', dimKeys: ['a', 'b'], title: 'Shape preview' },
  note: '📐 Pythagorean theorem: a² + b² = c². For right triangles only.',
})
