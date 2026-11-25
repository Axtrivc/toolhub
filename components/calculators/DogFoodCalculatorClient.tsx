'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { dogFoodCalculatorL10n } from '@/lib/i18n/tools-l10n/dog-food-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'dog-food-calculator': dogFoodCalculatorL10n })

// ───────────────────────────────────────────
// Dog Food & Calorie Calculator(狗粮喂食量)
// ───────────────────────────────────────────
export const DogFoodCalculatorClient = makeCalculatorClient({
  slug: 'dog-food-calculator',
  l10n: dogFoodCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Medium neutered dog', values: { weight: '20', activity: '1.6', basis: 'cup', density: '375', gramsPerCup: '110' } },
    { label: 'Large breed puppy', values: { weight: '15', activity: '2', basis: 'cup', density: '390', gramsPerCup: '120' } },
    { label: 'Small senior on a diet', values: { weight: '6', activity: '1.2', basis: '100g', density: '360', gramsPerCup: '95' } },
  ],
  inputs: [
    { key: 'weight', label: 'Dog weight', suffix: 'kg', default: '20', slider: { min: 1, max: 90, step: 0.5 } },
    {
      key: 'activity',
      label: 'Life stage & activity (MER factor)',
      default: '1.6',
      options: [
        { label: 'Weight loss / senior (×1.2)', value: '1.2' },
        { label: 'Neutered adult (×1.6)', value: '1.6' },
        { label: 'Intact adult (×1.8)', value: '1.8' },
        { label: 'Puppy 4–12 months (×2)', value: '2' },
        { label: 'Active / working (×2.5)', value: '2.5' },
        { label: 'Puppy under 4 months (×3)', value: '3' },
      ],
    },
    {
      key: 'basis',
      label: 'Food label basis',
      default: 'cup',
      options: [
        { label: 'kcal per cup', value: 'cup' },
        { label: 'kcal per 100 g', value: '100g' },
      ],
    },
    { key: 'density', label: 'Calorie density on the label', suffix: 'kcal', default: '375', slider: { min: 100, max: 600, step: 5 } },
    { key: 'gramsPerCup', label: 'Grams per cup (bag label)', suffix: 'g', default: '110', slider: { min: 40, max: 200, step: 5 } },
  ],
  outputs: [
    { key: 'mer', label: 'Daily energy need (MER)', highlight: true },
    { key: 'rer', label: 'Resting energy (RER)' },
    { key: 'activityExtra', label: 'Activity portion (MER − RER)' },
    { key: 'cups', label: 'Daily food amount', sublabel: 'Standard 8 oz measuring cup' },
    { key: 'grams', label: 'Daily food by weight' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('dog-food-calculator', locale, key, fb)
    const weight = toNumStrict(v.weight)
    const factor = toNumStrict(v.activity)
    const density = toNumStrict(v.density)
    const gramsPerCup = toNumStrict(v.gramsPerCup)
    if ([weight, factor, density, gramsPerCup].some((n) => Number.isNaN(n)) || !(weight > 0) || weight > 120 || !(factor > 0) || !(density > 0) || !(gramsPerCup > 0)) {
      return {
        mer: `⚠️ ${T('errInvalid', 'Enter a positive weight up to 120 kg and positive label values')}`,
        rer: '—', activityExtra: '—', cups: '—', grams: '—',
      }
    }
    // RER = 70 × 体重(kg)^0.75;MER = RER × 生命阶段系数(AAHA 系数表)
    const rer = 70 * Math.pow(weight, 0.75)
    const mer = rer * factor
    // kcal/cup → 杯;kcal/100g → 克;再经每杯克重互算,两种标注口径等价
    const cupsPerDay = v.basis === '100g' ? mer / (density / 100) / gramsPerCup : mer / density
    const gramsPerDay = cupsPerDay * gramsPerCup
    return {
      mer: `${fmtNum(mer, 0)} kcal/day`,
      rer: `${fmtNum(rer, 0)} kcal/day`,
      activityExtra: `${fmtNum(mer - rer, 0)} kcal/day`,
      cups: `${fmtNum(cupsPerDay, 2)} ${T('cupsWord', 'cups/day')}`,
      grams: `${fmtNum(gramsPerDay, 0)} g/day`,
    }
  },
  chart: {
    title: 'Where the daily calories come from',
    centerLabel: 'MER',
    slices: [
      { valueKey: 'rer', label: 'Resting need (RER)', color: 'var(--chart-coral)' },
      { valueKey: 'activityExtra', label: 'Activity multiplier', color: 'var(--chart-teal)' },
    ],
  },
  note: '💡 Split the daily amount into 2 meals (3 for puppies). Weigh food in grams for accuracy — measuring cups vary by ±20%. Any diet change should transition over 7–10 days; for weight-loss plans ask your vet.',
})
