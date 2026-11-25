'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { EmergencyFundCalculatorL10n } from '@/lib/i18n/tools-l10n/emergency-fund-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'emergency-fund-calculator': EmergencyFundCalculatorL10n })

// ───────────────────────────────────────────
// Emergency Fund Calculator (储备金目标与攒够月数)
// ───────────────────────────────────────────
export const EmergencyFundCalculatorClient = makeCalculatorClient({
  slug: 'emergency-fund-calculator',
  l10n: EmergencyFundCalculatorL10n,
  urlState: true,
  sample: { monthlyExpenses: '3500', currentSavings: '4000', monthlySave: '500', targetMonths: '6' },
  presets: [
    { label: 'Single income, starting out', values: { monthlyExpenses: '3000', currentSavings: '1000', monthlySave: '400', targetMonths: '6' } },
    { label: 'Freelancer safety line', values: { monthlyExpenses: '4000', currentSavings: '8000', monthlySave: '600', targetMonths: '9' } },
    { label: 'Nearly there', values: { monthlyExpenses: '3500', currentSavings: '15000', monthlySave: '500', targetMonths: '6' } },
  ],
  inputs: [
    { key: 'monthlyExpenses', label: 'Monthly essential expenses', suffix: '$', default: '3500', slider: { min: 500, max: 15000, step: 100 } },
    { key: 'currentSavings', label: 'Current emergency savings', suffix: '$', default: '4000', slider: { min: 0, max: 100000, step: 500 } },
    { key: 'monthlySave', label: 'Saving per month', suffix: '$', default: '500', slider: { min: 0, max: 5000, step: 50 } },
    { key: 'targetMonths', label: 'Target size (months)', default: '6', options: [
      { label: '3', value: '3' },
      { label: '6', value: '6' },
      { label: '9', value: '9' },
      { label: '12', value: '12' },
    ]},
  ],
  outputs: [
    { key: 'target', label: 'Target fund', highlight: true },
    { key: 'gap', label: 'Still needed' },
    { key: 'monthsToGoal', label: 'Months to reach goal' },
    { key: 'coverage', label: 'Coverage today' },
    { key: 'progress', label: 'Funded' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tui('emergency-fund-calculator', locale, k, fb)
    const expenses = toNumStrict(v.monthlyExpenses)
    const savings = toNum(v.currentSavings)
    const monthlySave = toNum(v.monthlySave)
    const months = toNum(v.targetMonths)
    if (!(expenses > 0) || savings < 0 || monthlySave < 0) {
      return { target: `⚠️ ${T('errInvalid', 'Expenses must be positive; savings and contributions non-negative')}`, gap: '—', monthsToGoal: '—', coverage: '—', progress: '—' }
    }
    const target = expenses * months
    const gap = Math.max(0, target - savings)
    const monthsToGoal = gap <= 0 ? T('funded', 'Fully funded ✓') : monthlySave > 0 ? `${fmtNum(gap / monthlySave, 1)} mo` : T('never', 'Never — saving $0 per month')
    return {
      target: fmtUSD(target),
      gap: fmtUSD(gap),
      monthsToGoal,
      coverage: `${fmtNum(savings / expenses, 1)} mo`,
      progress: `${fmtNum(Math.min(100, (savings / target) * 100), 1)}%`,
    }
  },
  chart: { kind: 'series', title: 'Path to a full fund' },
  series: (v) => {
    const expenses = toNumStrict(v.monthlyExpenses)
    const savings = toNum(v.currentSavings)
    const monthlySave = toNum(v.monthlySave)
    const months = toNum(v.targetMonths)
    if (!(expenses > 0) || savings < 0 || monthlySave < 0) return null
    const target = expenses * months
    const gap = Math.max(0, target - savings)
    // 图窗口:未达标取整后夹在 [6,60] 个月;已达标/无月存时平铺 12 个月
    const n = gap > 0 && monthlySave > 0 ? Math.min(60, Math.max(6, Math.ceil(gap / monthlySave))) : 12
    const xLabels: string[] = []
    const balance: number[] = []
    const targetLine: number[] = []
    let bal = savings
    for (let m = 0; m <= n; m++) {
      xLabels.push(m === 0 ? 'Now' : `M${m}`)
      balance.push(bal)
      targetLine.push(target)
      bal += monthlySave
    }
    return {
      xLabels,
      lines: [
        { key: 'balance', label: 'Savings balance', color: 'var(--chart-teal)', points: balance, area: true },
        { key: 'target', label: 'Target', color: 'var(--chart-ink)', points: targetLine, dashed: true },
      ],
      formatY: (n2) => fmtUSD(n2, 0),
    }
  },
  note: '🛟 Three months fits stable dual incomes; six is the standard for single earners; freelancers and seasonal workers often want nine to twelve. Count only the must-pays — rent, food, utilities, insurance, minimum debt payments — and keep the cash in a high-yield savings account, not the market.',
})
