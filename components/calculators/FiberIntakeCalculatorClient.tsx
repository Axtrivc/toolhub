'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { FiberIntakeCalculatorL10n } from '@/lib/i18n/tools-l10n/fiber-intake-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'fiber-intake-calculator': FiberIntakeCalculatorL10n })

// ───────────────────────────────────────────
// Fiber Intake(年龄 + 性别 → AI 目标 + 食物等价)
// ───────────────────────────────────────────
function fiberTargetFor(age: number, male: boolean): { grams: number; basisKey: string } {
  if (age <= 3) return { grams: 19, basisKey: 'basis.child1' }
  if (age <= 8) return { grams: 25, basisKey: 'basis.child2' }
  if (age <= 13) return male ? { grams: 31, basisKey: 'basis.boy9' } : { grams: 26, basisKey: 'basis.girl9' }
  if (age <= 18) return male ? { grams: 38, basisKey: 'basis.boy14' } : { grams: 26, basisKey: 'basis.girl9' }
  if (age <= 50) return male ? { grams: 38, basisKey: 'basis.m19' } : { grams: 25, basisKey: 'basis.f19' }
  return male ? { grams: 30, basisKey: 'basis.m51' } : { grams: 21, basisKey: 'basis.f51' }
}

const FIBER_BASIS_FALLBACK: Record<string, string> = {
  'basis.child1': 'Toddlers 1-3 years',
  'basis.child2': 'Children 4-8 years',
  'basis.boy9': 'Boys 9-13 years',
  'basis.boy14': 'Males 14-18 years',
  'basis.m19': 'Males 19-50 years',
  'basis.m51': 'Males 51+ years',
  'basis.girl9': 'Girls & women 9-18 years',
  'basis.f19': 'Women 19-50 years',
  'basis.f51': 'Women 51+ years',
}

export const FiberIntakeCalculatorClient = makeCalculatorClient({
  slug: 'fiber-intake-calculator',
  l10n: FiberIntakeCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'age', label: 'Age', default: '35', slider: { min: 1, max: 100, step: 1 } },
    { key: 'sex', label: 'Sex', default: 'male', options: [
      { label: 'Male', value: 'male' },
      { label: 'Female', value: 'female' },
    ]},
  ],
  outputs: [
    { key: 'target', label: 'Daily fiber target', highlight: true, sublabel: 'Adequate Intake' },
    { key: 'basis', label: 'Based on' },
    { key: 'lentils', label: 'Cooked lentils', sublabel: '15.5 g per cup' },
    { key: 'raspberries', label: 'Raspberries', sublabel: '8 g per cup' },
    { key: 'chia', label: 'Chia seeds', sublabel: '4.1 g per tbsp' },
  ],
  compute: (v, locale) => {
    const age = toNum(v.age)
    if (!Number.isInteger(age) || age < 1 || age > 120) {
      return {
        target: `⚠️ ${tui('fiber-intake-calculator', locale, 'errInvalid', 'Enter an age between 1 and 120')}`,
        basis: '—', lentils: '—', raspberries: '—', chia: '—',
      }
    }
    const { grams, basisKey } = fiberTargetFor(age, v.sex !== 'female')
    return {
      target: `${fmtNum(grams, 0)} g/day`,
      basis: tui('fiber-intake-calculator', locale, basisKey, FIBER_BASIS_FALLBACK[basisKey]),
      lentils: `${fmtNum(grams / 15.5, 1)} cups`,
      raspberries: `${fmtNum(grams / 8, 1)} cups`,
      chia: `${fmtNum(grams / 4.1, 1)} tbsp`,
    }
  },
  chart: { kind: 'compare', title: 'What one serving contributes' },
  compare: (v) => {
    const age = toNum(v.age)
    if (!Number.isInteger(age) || age < 1 || age > 120) return null
    const { grams } = fiberTargetFor(age, v.sex !== 'female')
    return {
      rows: [
        // 单系列语义:四根条统一蓝色,与唯一图例 "Fiber grams" 一致
        // (段标签全部同名时图例按标签去重只剩一个蓝色方块,若各条异色
        // 就会出现"绿/粉/紫条配蓝色图例"的错配;食物名无法走 cmpseg.*
        // 按行翻译,故取统一色而非按行改标签)
        { label: 'Daily target', segments: [{ label: 'Fiber grams', value: grams, color: 'var(--chart-coral)' }] },
        { label: 'Lentils 1 cup', segments: [{ label: 'Fiber grams', value: 15.5, color: 'var(--chart-coral)' }] },
        { label: 'Raspberries 1 cup', segments: [{ label: 'Fiber grams', value: 8, color: 'var(--chart-coral)' }] },
        { label: 'Chia 1 tbsp', segments: [{ label: 'Fiber grams', value: 4.1, color: 'var(--chart-coral)' }] },
      ],
      formatTotal: (n) => `${n.toFixed(1)} g`,
    }
  },
  presets: [
    { label: 'Man in his 30s', values: { age: '35', sex: 'male' } },
    { label: 'Woman in her 60s', values: { age: '65', sex: 'female' } },
    { label: 'Teen boy', values: { age: '15', sex: 'male' } },
  ],
  note: '🥣 Targets are the IOM Adequate Intakes: 38 g for men 19-50, 25 g for women 19-50, stepping down after 51. Rule of thumb: 14 g per 1,000 kcal. Ramp up slowly and drink water — jumping 20 g overnight is a recipe for bloating.',
})
