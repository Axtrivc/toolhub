'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { ProteinIntakeCalculatorL10n } from '@/lib/i18n/tools-l10n/protein-intake-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'protein-intake-calculator': ProteinIntakeCalculatorL10n })

// ── 蛋白质摄入计算器 ──
export const ProteinIntakeCalculatorClient = makeCalculatorClient({
  slug: 'protein-intake-calculator',
  l10n: ProteinIntakeCalculatorL10n,
  inputs: [
    { key: 'weight', label: 'Weight', suffix: 'kg', default: '70' },
    { key: 'activity', label: 'Activity level', default: 'moderate', options: [
      { label: 'Sedentary (little exercise)', value: 'sedentary' },
      { label: 'Lightly active', value: 'light' },
      { label: 'Moderately active', value: 'moderate' },
      { label: 'Very active / strength training', value: 'athlete' },
    ]},
    { key: 'goal', label: 'Goal', default: 'maintain', options: [
      { label: 'Maintain weight', value: 'maintain' },
      { label: 'Build muscle', value: 'gain' },
      { label: 'Lose fat', value: 'lose' },
    ]},
  ],
  outputs: [
    { key: 'range', label: 'Daily protein target', highlight: true },
    { key: 'perMeal', label: 'Per meal (4 meals)' },
    { key: 'basis', label: 'Basis' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('protein-intake-calculator', locale, key, fb)
    const weight = toNumStrict(v.weight)
    if (isNaN(weight) || weight <= 0 || weight > 500) {
      return { range: `⚠️ ${T('errInvalid', 'Enter a valid weight in kg')}`, perMeal: '—', basis: '—' }
    }
    // g/kg 区间:sports-nutrition 共识(ACSM/ISSN):久坐 0.8,轻 1.0-1.2,
    // 中等 1.2-1.6,力量/耐力训练 1.6-2.2;增肌取上限侧,减脂保氮取 1.8-2.7(高蛋白饮食)
    const base: Record<string, [number, number]> = {
      sedentary: [0.8, 1.2],
      light: [1.0, 1.4],
      moderate: [1.2, 1.6],
      athlete: [1.6, 2.2],
    }
    let [lo, hi] = base[v.activity] ?? base['moderate']
    if (v.goal === 'gain') hi = Math.max(hi, 2.0)
    if (v.goal === 'lose') {
      lo = Math.max(lo, 1.6)
      hi = Math.min(Math.max(hi, 2.2), 2.7)
    }
    const loG = Math.round(weight * lo)
    const hiG = Math.round(weight * hi)
    // basis 里的活动/目标复用选项的 opt.* 本地化 key(en 回退即原值)
    const actLabel = T(`opt.activity.${v.activity}`, v.activity)
    const goalLabel = T(`opt.goal.${v.goal}`, v.goal)
    return {
      range: `${loG}–${hiG} g per day`,
      perMeal: `${Math.round(loG / 4)}–${Math.round(hiG / 4)} g`,
      basis: `${fmtNum(lo, 1)}–${fmtNum(hi, 1)} g × ${Math.round(weight)} kg (${actLabel}/${goalLabel})`,
    }
  },
  note: '🥩 Ranges follow ISSN & ACSM position stands: 0.8 g/kg is the RDA floor for sedentary adults; training and caloric deficits raise needs. Spread intake across 3-5 meals.',
  chart: {
    kind: 'gauge',
    title: 'Your Range on the g/kg Scale',
    valueKey: 'range',
    min: 0,
    // 量程 = 3 g/kg × 体重(覆盖减脂上限 2.7 g/kg 仍有余量)
    max: (v) => Math.max(60, Math.round(toNum(v.weight) * 3)),
    // 区间阈值随输入(与 compute 同口径的 g/kg 区间表);个人区间带绿色
    zones: (v) => {
      const weight = toNum(v.weight)
      if (!(weight > 0) || weight > 500) return []
      const base: Record<string, [number, number]> = {
        sedentary: [0.8, 1.2],
        light: [1.0, 1.4],
        moderate: [1.2, 1.6],
        athlete: [1.6, 2.2],
      }
      let [lo, hi] = base[v.activity] ?? base['moderate']
      if (v.goal === 'gain') hi = Math.max(hi, 2.0)
      if (v.goal === 'lose') {
        lo = Math.max(lo, 1.6)
        hi = Math.min(Math.max(hi, 2.2), 2.7)
      }
      const cap = Math.max(60, Math.round(weight * 3))
      return [
        { upTo: Math.round(weight * lo), color: 'var(--chart-coral)', label: 'Below your range' },
        { upTo: Math.round(weight * hi), color: 'var(--chart-teal)', label: 'Your target range' },
        { upTo: cap, color: 'var(--chart-amber)', label: 'Above range' },
      ]
    },
    formatValue: (n) => `${Math.round(n)} g`,
  },
})
