'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { StepsToCaloriesCalculatorL10n } from '@/lib/i18n/tools-l10n/steps-to-calories-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'steps-to-calories-calculator': StepsToCaloriesCalculatorL10n })

// ── 步数换卡路里 ──
export const StepsToCaloriesCalculatorClient = makeCalculatorClient({
  slug: 'steps-to-calories-calculator',
  l10n: StepsToCaloriesCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'steps', label: 'Daily steps', default: '10000', slider: { min: 0, max: 30000, step: 500 } },
    { key: 'weight', label: 'Weight', suffix: 'kg', default: '70', slider: { min: 30, max: 200, step: 1 } },
    { key: 'height', label: 'Height', suffix: 'cm', default: '175', slider: { min: 120, max: 220, step: 1 } },
    { key: 'pace', label: 'Walking pace', default: 'moderate', options: [
      { label: 'Slow stroll (≈3 km/h)', value: 'slow' },
      { label: 'Moderate walk (≈5 km/h)', value: 'moderate' },
      { label: 'Brisk walk (≈6.5 km/h)', value: 'brisk' },
    ]},
  ],
  outputs: [
    { key: 'calories', label: 'Calories burned', highlight: true },
    { key: 'distanceKm', label: 'Distance' },
    { key: 'distanceMi', label: 'Distance (miles)' },
    { key: 'minutes', label: 'Active minutes' },
  ],
  compute: (v, locale) => {
    const steps = toNum(v.steps)
    const weight = toNum(v.weight)
    const height = toNum(v.height)
    if (steps < 0 || weight <= 0 || height <= 0) {
      return { calories: `⚠️ ${tui('steps-to-calories-calculator', locale, 'errInvalid', 'Enter positive values')}`, distanceKm: '—', distanceMi: '—', minutes: '—' }
    }
    // 步长 ≈ 身高 × 0.414(步行);速度→MET:slow 2.8 / moderate 3.5 / brisk 5.0
    const strideM = (height / 100) * 0.414
    const km = (steps * strideM) / 1000
    const met = v.pace === 'slow' ? 2.8 : v.pace === 'brisk' ? 5.0 : 3.5
    const speedKmh = v.pace === 'slow' ? 3 : v.pace === 'brisk' ? 6.5 : 5
    const hours = km / speedKmh
    const kcal = met * weight * hours
    return {
      calories: `${fmtNum(kcal, 0)} kcal`,
      distanceKm: `${fmtNum(km, 2)} km`,
      distanceMi: `${fmtNum(km / 1.609344, 2)} mi`,
      minutes: `${Math.round(hours * 60)} min`,
    }
  },
  chart: { kind: 'compare', title: 'Steps vs daily goal' },
  compare: (v) => {
    const steps = toNum(v.steps)
    if (!(steps >= 0)) return null
    const done = Math.min(steps, 10000)
    return {
      rows: [
        { label: 'Your day', segments: [
          { label: 'Steps done', value: done, color: 'var(--chart-teal)' },
          { label: 'To goal', value: Math.max(0, 10000 - done), color: 'var(--chart-pale)' },
        ] },
        { label: 'Daily goal', segments: [{ label: 'Goal', value: 10000, color: 'var(--chart-coral)' }] },
      ],
      formatTotal: (n) => `${Math.round(n).toLocaleString('en-US')}`,
    }
  },
  note: '👟 Estimates via MET method (2011 Compendium). Fitness trackers often read high because they credit all movement including BMR overlap. 10,000 steps ≈ 7-8 km for average adults.',
})
