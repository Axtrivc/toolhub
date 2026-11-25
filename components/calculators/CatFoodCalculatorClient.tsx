'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { CatFoodCalculatorL10n } from '@/lib/i18n/tools-l10n/cat-food-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'cat-food-calculator': CatFoodCalculatorL10n })

// ─────────────────────────────────────────────
// Cat Food Calculator(RER × 猫用系数 → 罐数/克数)
// ─────────────────────────────────────────────
export const CatFoodCalculatorClient = makeCalculatorClient({
  slug: 'cat-food-calculator',
  l10n: CatFoodCalculatorL10n,
  urlState: true,
  sample: { weight: '4', factor: '1.2', basis: 'can', density: '95', canWeight: '85' },
  presets: [
    { label: 'Neutered indoor (4 kg)', values: { weight: '4', factor: '1.2', basis: 'can', density: '95', canWeight: '85' } },
    { label: 'Weight-loss plan (6 kg)', values: { weight: '6', factor: '0.8', basis: '100g', density: '380', canWeight: '85' } },
    { label: 'Kitten (2 kg)', values: { weight: '2', factor: '2.5', basis: 'can', density: '90', canWeight: '85' } },
  ],
  inputs: [
    { key: 'weight', label: 'Cat weight', suffix: 'kg', default: '4', slider: { min: 1, max: 10, step: 0.25 } },
    { key: 'factor', label: 'Life stage & activity (MER factor)', default: '1.2', options: [
      { label: 'Weight loss (×0.8)', value: '0.8' },
      { label: 'Neutered adult (×1.2)', value: '1.2' },
      { label: 'Intact adult (×1.4)', value: '1.4' },
      { label: 'Active / outdoor (×1.6)', value: '1.6' },
      { label: 'Kitten 4-12 months (×2.5)', value: '2.5' },
    ]},
    { key: 'basis', label: 'Food label basis', default: 'can', options: [
      { label: 'kcal per can', value: 'can' },
      { label: 'kcal per 100 g', value: '100g' },
    ]},
    { key: 'density', label: 'Calorie density on the label', suffix: 'kcal', default: '95', slider: { min: 60, max: 500, step: 5 } },
    { key: 'canWeight', label: 'Grams per can (for cans)', suffix: 'g', default: '85', slider: { min: 40, max: 250, step: 5 } },
  ],
  outputs: [
    { key: 'mer', label: 'Daily energy need (MER)', highlight: true },
    { key: 'rer', label: 'Resting energy (RER)' },
    { key: 'activityExtra', label: 'Activity portion (MER − RER)' },
    { key: 'cans', label: 'Cans per day', sublabel: 'Wet food (can basis)' },
    { key: 'grams', label: 'Daily food by weight' },
    { key: 'perMeal', label: 'Per meal', sublabel: 'Split into 2 meals' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('cat-food-calculator', locale, key, fb)
    const weight = toNumStrict(v.weight)
    const factor = toNumStrict(v.factor)
    const density = toNumStrict(v.density)
    const canWeight = toNumStrict(v.canWeight)
    if ([weight, factor, density, canWeight].some((n) => Number.isNaN(n)) || !(weight >= 0.5) || weight > 15 || !(factor > 0) || !(density > 0) || !(canWeight > 0)) {
      return {
        mer: `⚠️ ${T('errInvalid', 'Enter a weight of 0.5-15 kg and positive label values')}`,
        rer: '—', activityExtra: '—', cans: '—', grams: '—', perMeal: '—',
        // 图表隐藏输出归零 → donut 无非零切片自动隐藏(否则 ⚠️ 文案里的
        // "0.5-15" 会被 parseNumeric 提取成 0.5,画出两块假切片)
        chartRer: '0 kcal/day', chartActivity: '0 kcal/day',
      }
    }
    // RER = 70 × kg^0.75(与犬同一公式);MER = RER × 猫用生命阶段系数(AAHA)
    const rer = 70 * Math.pow(weight, 0.75)
    const mer = rer * factor
    let cans: number | null = null
    let gramsPerDay: number
    if (v.basis === '100g') {
      gramsPerDay = mer / (density / 100)
    } else {
      cans = mer / density
      gramsPerDay = cans * canWeight
    }
    // 图表隐藏输出:donut 只吃非负两段。factor < 1(减肥喂食低于 RER)时
    // "活动增量"是负数、RER 反而高于 MER——环形图表达不了负段,此时两段清零、
    // 整图隐藏,避免"满圈 RER 却标着 MER 中心"的误导(结果卡仍如实显示负值)
    const chartRer = factor >= 1 ? rer : 0
    const chartActivity = Math.max(0, mer - rer)
    return {
      mer: `${fmtNum(mer, 0)} kcal/day`,
      rer: `${fmtNum(rer, 0)} kcal/day`,
      activityExtra: `${fmtNum(mer - rer, 0)} kcal/day`,
      cans: cans === null ? '—' : `${fmtNum(cans, 2)} ${T('cupsWord', 'cans/day')}`,
      grams: `${fmtNum(gramsPerDay, 0)} g/day`,
      // 按每日 2 餐拆分(note 同款建议:猫每日至少分 2 餐喂),兼补齐 3 列网格尾行
      perMeal: `${fmtNum(gramsPerDay / 2, 0)} g`,
      chartRer: `${fmtNum(chartRer, 0)} kcal/day`,
      chartActivity: `${fmtNum(chartActivity, 0)} kcal/day`,
    }
  },
  chart: {
    title: 'Where the daily calories come from',
    centerLabel: 'MER',
    slices: [
      { valueKey: 'chartRer', label: 'Resting need (RER)', color: 'var(--chart-coral)' },
      { valueKey: 'chartActivity', label: 'Activity multiplier', color: 'var(--chart-teal)' },
    ],
  },
  note: '🐟 RER = 70 × weight(kg)^0.75 kcal/day, then a life-stage factor — an indoor neutered cat needs just ×1.2. Split the daily amount into at least 2 meals; most wet foods run ≈1 kcal per gram. Cats must lose weight slowly (crash dieting causes hepatic lipidosis) — design diets with your vet.',
})
