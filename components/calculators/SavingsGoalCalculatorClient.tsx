'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { savingsGoalCalculatorL10n } from '@/lib/i18n/tools-l10n/savings-goal-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'savings-goal-calculator': savingsGoalCalculatorL10n })

// ── 金融类 ──

export const SavingsGoalCalculatorClient = makeCalculatorClient({
  slug: 'savings-goal-calculator',
  l10n: savingsGoalCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'goal', label: 'Savings goal', suffix: '$', default: '50000' },
    { key: 'current', label: 'Currently saved', suffix: '$', default: '5000' },
    { key: 'rate', label: 'Annual return', suffix: '%', default: '4', slider: { min: 0, max: 12, step: 0.1 } },
    { key: 'years', label: 'Years to goal', default: '5', slider: { min: 1, max: 40, step: 1 } },
  ],
  outputs: [
    { key: 'monthly', label: 'Monthly contribution needed', highlight: true },
    { key: 'gap', label: 'Amount to save' },
    { key: 'growth', label: 'Investment growth' },
  ],
  compute: (v, locale) => {
    const goal = toNum(v.goal)
    const current = toNum(v.current)
    if (toNum(v.years) <= 0) return { monthly: `⚠️ ${tui('savings-goal-calculator', locale, 'errYears', 'Years must be greater than 0')}`, gap: '—', growth: '—' }
    const rate = toNum(v.rate) / 100 / 12
    const months = toNum(v.years) * 12
    const futureCurrent = rate === 0 ? current : current * Math.pow(1 + rate, months)
    const gap = Math.max(0, goal - futureCurrent)
    let monthly = 0
    if (gap > 0) {
      monthly = rate === 0 ? gap / months : (gap * rate) / (Math.pow(1 + rate, months) - 1)
    }
    const totalContributed = current + monthly * months
    return {
      monthly: fmtUSD(monthly),
      gap: fmtUSD(gap),
      growth: fmtUSD(Math.max(0, goal - totalContributed)),
    }
  },
  note: '🎯 Finds the monthly amount needed to hit any savings goal, accounting for investment growth on what you already have.',
  chart: { kind: 'series', title: 'Path to Your Goal' },
  // 存款路径曲线:按 compute 反推的月存款逐年复利到目标;goal 恒定虚线参照
  series: (v) => {
    const goal = toNum(v.goal)
    const current = toNum(v.current)
    const years = Math.round(toNum(v.years))
    if (!(goal > 0) || current < 0 || years <= 0 || years > 60) return null
    const rate = toNum(v.rate) / 100 / 12
    const months = years * 12
    const futureCurrent = rate === 0 ? current : current * Math.pow(1 + rate, months)
    const gap = Math.max(0, goal - futureCurrent)
    const monthly = gap > 0 ? (rate === 0 ? gap / months : (gap * rate) / (Math.pow(1 + rate, months) - 1)) : 0
    const balance: number[] = []
    const xLabels: string[] = []
    let bal = current
    for (let y = 0; y <= years; y++) {
      if (y > 0) {
        for (let m = 0; m < 12; m++) bal = bal * (1 + rate) + monthly
      }
      balance.push(Math.max(0, bal))
      xLabels.push(`Y${y}`)
    }
    return {
      xLabels,
      lines: [
        { key: 'savings', label: 'Your savings', color: 'var(--chart-teal)', points: balance, area: true },
        { key: 'goal', label: 'Goal', color: 'var(--chart-coral)', points: xLabels.map(() => goal), dashed: true },
      ],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
})
