'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { macroCalculatorL10n } from '@/lib/i18n/tools-l10n/macro-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'macro-calculator': macroCalculatorL10n })

export const MacroCalculatorClient = makeCalculatorClient({
  slug: 'macro-calculator',
  l10n: macroCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'calories', label: 'Daily calorie target', default: '2000' },
    { key: 'goal', label: 'Goal', default: 'maintain', options: [
      { label: 'Lose weight (low carb)', value: 'lose' },
      { label: 'Maintain', value: 'maintain' },
      { label: 'Build muscle (high protein)', value: 'gain' },
    ]},
  ],
  outputs: [
    { key: 'protein', label: 'Protein', sublabel: '4 cal/g' },
    { key: 'carbs', label: 'Carbs', sublabel: '4 cal/g' },
    { key: 'fat', label: 'Fat', sublabel: '9 cal/g' },
    { key: 'total', label: 'Total calories', sublabel: 'kcal / day', highlight: true },
  ],
  compute: (v, locale): Record<string, string> => {
    const cal = toNum(v.calories)
    // 非法热量(负数/0/Infinity)会把负克数或 "—" 直接当营养建议渲染 → 源头拦截给友好错误
    if (!(cal > 0)) {
      return {
        protein: '—',
        carbs: '—',
        fat: '—',
        total: `⚠️ ${tui('macro-calculator', locale, 'errCalories', 'Enter a daily calorie target greater than 0')}`,
      }
    }
    let pPct: number, cPct: number, fPct: number
    if (v.goal === 'lose') { pPct = 0.40; cPct = 0.30; fPct = 0.30 }
    else if (v.goal === 'gain') { pPct = 0.35; cPct = 0.45; fPct = 0.20 }
    else { pPct = 0.30; cPct = 0.40; fPct = 0.30 }
    const protein = (cal * pPct) / 4
    const carbs = (cal * cPct) / 4
    const fat = (cal * fPct) / 9
    return {
      protein: `${fmtNum(protein, 0)} g (${fmtNum(pPct * 100, 0)}%)`,
      carbs: `${fmtNum(carbs, 0)} g (${fmtNum(cPct * 100, 0)}%)`,
      fat: `${fmtNum(fat, 0)} g (${fmtNum(fPct * 100, 0)}%)`,
      total: fmtNum(cal, 0),
      // 隐藏的卡路里分量(不放 outputs,只供 chart 按卡路里画饼图,物理意义正确)
      proteinCal: fmtNum(cal * pPct, 0),
      carbsCal: fmtNum(cal * cPct, 0),
      fatCal: fmtNum(cal * fPct, 0),
    }
  },
  note: '🍽️ Splits daily calories into protein/carbs/fat. Aim for 1.6-2.2g protein per kg body weight for muscle gain.',
  chart: {
    title: 'Calorie Breakdown by Macro',
    centerLabel: 'Calories',
    slices: [
      { valueKey: 'proteinCal', label: 'Protein', color: 'var(--chart-coral)' },
      { valueKey: 'carbsCal', label: 'Carbs', color: 'var(--chart-teal)' },
      { valueKey: 'fatCal', label: 'Fat', color: 'var(--chart-amber)' },
    ],
  },
})
