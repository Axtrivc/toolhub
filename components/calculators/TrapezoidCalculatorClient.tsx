'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { trapezoidCalculatorL10n } from '@/lib/i18n/tools-l10n/trapezoid-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'trapezoid-calculator': trapezoidCalculatorL10n })

// ── 几何类 ──

export const TrapezoidCalculatorClient = makeCalculatorClient({
  slug: 'trapezoid-calculator',
  l10n: trapezoidCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'a', label: 'Top side (a)', default: '5', slider: { min: 1, max: 50, step: 0.5 } },
    { key: 'b', label: 'Bottom side (b)', default: '10', slider: { min: 1, max: 50, step: 0.5 } },
    { key: 'h', label: 'Height (h)', default: '4', slider: { min: 1, max: 50, step: 0.5 } },
  ],
  outputs: [{ key: 'area', label: 'Area', highlight: true, sublabel: '(a + b)/2 × h' }],
  compute: (v, locale) => {
    const a = toNum(v.a)
    const b = toNum(v.b)
    const h = toNum(v.h)
    // 负边长/负高无几何意义(可能拼出看似合理的负面积),与 cube/sphere 一致拦截
    if (a < 0 || b < 0 || h < 0) {
      return { area: `⚠️ ${tui('trapezoid-calculator', locale, 'errNonNegative', 'Sides and height cannot be negative')}` }
    }
    // 公式放 sublabel,值保持纯数字(避免污染 Copy Summary / CSV)
    return { area: fmtNum(((a + b) / 2) * h, 4) }
  },
  chart: { kind: 'shape', shape: 'trapezoid', dimKeys: ['a', 'b', 'h'], title: 'Shape preview' },
  note: '📐 Trapezoid area = average of parallel sides × height.',
})
