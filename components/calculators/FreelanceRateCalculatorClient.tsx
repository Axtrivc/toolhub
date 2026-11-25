'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNumStrict } from '@/lib/format'
import { freelanceRateCalculatorL10n } from '@/lib/i18n/tools-l10n/freelance-rate-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'freelance-rate-calculator': freelanceRateCalculatorL10n })

// ───────────────────────────────────────────
// Freelance Rate Calculator (自由职业定价计算器)
// ───────────────────────────────────────────
export const FreelanceRateCalculatorClient = makeCalculatorClient({
  slug: 'freelance-rate-calculator',
  l10n: freelanceRateCalculatorL10n,
  urlState: true,
  allowCompare: true,
  presets: [
    { label: 'Consultant ($120k target)', values: { targetIncome: '120000', billableHours: '25', weeksPerYear: '46', businessExpenses: '12000', taxRate: '30', profitMargin: '15' } },
    { label: 'Designer ($75k target)', values: { targetIncome: '75000', billableHours: '20', weeksPerYear: '44', businessExpenses: '6000', taxRate: '25', profitMargin: '10' } },
    { label: 'Writer ($50k target)', values: { targetIncome: '50000', billableHours: '22', weeksPerYear: '48', businessExpenses: '3000', taxRate: '20', profitMargin: '10' } },
  ],
  inputs: [
    { key: 'targetIncome', label: 'Target annual take-home salary', suffix: '$', default: '85000', slider: { min: 20000, max: 300000, step: 2500 } },
    { key: 'billableHours', label: 'Billable hours / week', suffix: 'hrs', default: '25', slider: { min: 5, max: 40, step: 1 } },
    { key: 'weeksPerYear', label: 'Working weeks / year', suffix: 'weeks', default: '46', slider: { min: 30, max: 52, step: 1 } },
    { key: 'businessExpenses', label: 'Annual business expenses', suffix: '$', default: '8000', slider: { min: 0, max: 50000, step: 500 } },
    { key: 'taxRate', label: 'Estimated tax rate (income + self-employment)', suffix: '%', default: '28', slider: { min: 10, max: 50, step: 1 } },
    { key: 'profitMargin', label: 'Business profit & buffer margin', suffix: '%', default: '15', slider: { min: 0, max: 35, step: 1 } },
  ],
  outputs: [
    { key: 'hourlyRate', label: 'Recommended hourly rate', highlight: true, sublabel: 'Covers taxes, expenses & profit' },
    { key: 'dayRate', label: 'Day rate (8h standard)' },
    { key: 'annualGross', label: 'Annual gross billing target', sublabel: 'Total invoices per year' },
    { key: 'minRate', label: 'Breakeven hourly rate', sublabel: 'Zero profit buffer' },
    { key: 'annualHours', label: 'Annual billable hours', sublabel: 'Weeks × weekly billable hours' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('freelance-rate-calculator', locale, key, fb)
    const target = toNumStrict(v.targetIncome)
    const hoursWeek = toNumStrict(v.billableHours)
    const weeksYear = toNumStrict(v.weeksPerYear)
    const expenses = toNumStrict(v.businessExpenses)
    const taxRate = toNumStrict(v.taxRate)
    const margin = toNumStrict(v.profitMargin)

    if (
      [target, hoursWeek, weeksYear, expenses, taxRate, margin].some((n) => Number.isNaN(n)) ||
      !(target > 0) || !(hoursWeek > 0) || !(weeksYear > 0) || expenses < 0 ||
      taxRate < 0 || taxRate >= 70 || margin < 0 || margin >= 60
    ) {
      return {
        hourlyRate: `⚠️ ${T('errInvalid', 'Enter valid target income, positive hours/weeks, and tax < 70%')}`,
        dayRate: '—', annualGross: '—', minRate: '—', annualHours: '—',
        takeHomeSlice: '—', taxSlice: '—', expenseSlice: '—', profitSlice: '—',
      }
    }

    // 倒推税前所需净收入:目标到手 ÷ (1 − 税率)
    const pretaxNeeded = target / (1 - taxRate / 100)
    // 包含商业开销后的最低保本营业额
    const totalBreakevenCost = pretaxNeeded + expenses
    // 加上利润/抗风险缓冲后的总开票目标:总成本 ÷ (1 − 利润率)
    const grossBilling = totalBreakevenCost / (1 - margin / 100)
    const totalHours = hoursWeek * weeksYear

    const hourly = grossBilling / totalHours
    const day = hourly * 8
    const minHourly = totalBreakevenCost / totalHours

    const taxesAmount = pretaxNeeded - target
    const profitAmount = grossBilling - totalBreakevenCost

    return {
      hourlyRate: fmtUSD(hourly, 2),
      dayRate: fmtUSD(day, 0),
      annualGross: fmtUSD(grossBilling, 0),
      minRate: fmtUSD(minHourly, 2),
      annualHours: `${fmtNum(totalHours, 0)} ${T('hrsWord', 'hrs')}`,
      takeHomeSlice: fmtUSD(target, 0),
      taxSlice: fmtUSD(taxesAmount, 0),
      expenseSlice: fmtUSD(expenses, 0),
      profitSlice: fmtUSD(profitAmount, 0),
    }
  },
  chart: {
    title: 'Gross Billing Breakdown',
    centerLabel: 'Billing',
    slices: [
      { valueKey: 'takeHomeSlice', label: 'Take-home salary', color: 'var(--chart-teal)' },
      { valueKey: 'taxSlice', label: 'Taxes', color: 'var(--chart-amber)' },
      { valueKey: 'expenseSlice', label: 'Business expenses', color: 'var(--chart-muted)' },
      { valueKey: 'profitSlice', label: 'Business profit buffer', color: 'var(--chart-coral)' },
    ],
  },
  note: '💡 Full-time employees work ~2,080 hours, but freelancers typically only bill ~1,000–1,200 hours per year due to non-billable client acquisition, admin, and unpaid vacation. Your pricing must cover self-employment taxes, equipment, subscriptions, and unpaid downtime.',
})
