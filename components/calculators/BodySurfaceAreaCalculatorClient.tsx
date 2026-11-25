'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { BodySurfaceAreaCalculatorL10n } from '@/lib/i18n/tools-l10n/body-surface-area-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'body-surface-area-calculator': BodySurfaceAreaCalculatorL10n })

// ───────────────────────────────────────────
// Body Surface Area(Mosteller / DuBois)
// ───────────────────────────────────────────
export const BodySurfaceAreaCalculatorClient = makeCalculatorClient({
  slug: 'body-surface-area-calculator',
  l10n: BodySurfaceAreaCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'height', label: 'Height', suffix: 'cm', default: '175', slider: { min: 120, max: 220, step: 1 } },
    { key: 'weight', label: 'Weight', suffix: 'kg', default: '70', slider: { min: 30, max: 200, step: 1 } },
  ],
  presets: [
    { label: 'Average adult', values: { height: '170', weight: '65' } },
    { label: 'Tall & heavy', values: { height: '190', weight: '100' } },
    { label: 'Smaller frame', values: { height: '155', weight: '48' } },
  ],
  outputs: [
    { key: 'mosteller', label: 'BSA — Mosteller', highlight: true, sublabel: '√(H × W ÷ 3600)' },
    { key: 'dubois', label: 'BSA — DuBois', sublabel: '0.007184 × H^0.725 × W^0.425' },
    { key: 'diff', label: 'Difference' },
    { key: 'cardiac', label: 'Cardiac index at 5 L/min', sublabel: 'CO ÷ BSA' },
  ],
  compute: (v, locale) => {
    const h = toNumStrict(v.height)
    const w = toNumStrict(v.weight)
    if (!(h > 0) || !(w > 0)) {
      return {
        mosteller: `⚠️ ${tui('body-surface-area-calculator', locale, 'errInvalid', 'Height and weight must be positive')}`,
        dubois: '—', diff: '—', cardiac: '—',
      }
    }
    const mosteller = Math.sqrt((h * w) / 3600)
    const dubois = 0.007184 * Math.pow(h, 0.725) * Math.pow(w, 0.425)
    return {
      mosteller: `${fmtNum(mosteller, 2)} m²`,
      dubois: `${fmtNum(dubois, 2)} m²`,
      // 两公式差值常在 0.001-0.05 m²:fmtNum 2 位小数会掉进 toExponential
      // 分支渲染成 "3.4810e-3 m²",故取 3 位小数保可读
      diff: `±${fmtNum(Math.abs(mosteller - dubois), 3)} m²`,
      cardiac: `${fmtNum(5 / ((mosteller + dubois) / 2), 2)} L/min/m²`,
    }
  },
  chart: { kind: 'compare', title: 'Mosteller vs DuBois' },
  compare: (v) => {
    const h = toNumStrict(v.height)
    const w = toNumStrict(v.weight)
    if (!(h > 0) || !(w > 0)) return null
    const mosteller = Math.sqrt((h * w) / 3600)
    const dubois = 0.007184 * Math.pow(h, 0.725) * Math.pow(w, 0.425)
    return {
      rows: [
        // 段标签按行给(Mosteller/DuBois 是人名,各语言同形,无需词典):
        // StackedCompareChart 的图例按段标签去重,全部段同名 'BSA' 时
        // 只剩一个蓝色图例,与绿色 DuBois 条对不上
        { label: 'Mosteller', segments: [{ label: 'Mosteller', value: mosteller, color: 'var(--chart-coral)' }] },
        { label: 'DuBois', segments: [{ label: 'DuBois', value: dubois, color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => `${n.toFixed(2)} m²`,
    }
  },
  note: '⚕️ Mosteller (1987) is the bedside standard — one line within ~2% of DuBois for most adults. BSA normalizes chemotherapy dosing (mg/m²), cardiac index (CO ÷ BSA, normal 2.5-4.0 L/min/m²), and renal function. Average adult ≈ 1.7-1.9 m².',
})
