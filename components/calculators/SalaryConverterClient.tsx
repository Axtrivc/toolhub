'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { salaryConverterL10n } from '@/lib/i18n/tools-l10n/salary-converter'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'salary-converter': salaryConverterL10n })

// ── 薪资换算(补完的唯一未上线工具)──

export const SalaryConverterClient = makeCalculatorClient({
  slug: 'salary-converter',
  l10n: salaryConverterL10n,
  urlState: true,
  inputs: [
    {
      key: 'unit',
      label: 'I get paid',
      default: 'annual',
      options: [
        { label: 'Annually', value: 'annual' },
        { label: 'Monthly', value: 'monthly' },
        { label: 'Semi-monthly', value: 'semimonthly' },
        { label: 'Bi-weekly', value: 'biweekly' },
        { label: 'Weekly', value: 'weekly' },
        { label: 'Hourly', value: 'hourly' },
      ],
    },
    { key: 'amount', label: 'Amount', suffix: '$', default: '60000', slider: { min: 0, max: 500000, step: 1000 } },
    { key: 'hours', label: 'Hours per week', default: '40', slider: { min: 1, max: 80, step: 1 } },
  ],
  outputs: [
    { key: 'annual', label: 'Annual salary', highlight: true },
    { key: 'monthly', label: 'Monthly' },
    { key: 'semimonthly', label: 'Semi-monthly' },
    { key: 'biweekly', label: 'Bi-weekly' },
    { key: 'weekly', label: 'Weekly' },
    { key: 'hourly', label: 'Hourly' },
  ],
  compute: (v, locale) => {
    const amount = toNum(v.amount)
    // 负金额会把所有周期都输出为负工资,与 hourly-to-salary 一致拦截
    if (amount < 0) {
      return {
        annual: `⚠️ ${tui('salary-converter', locale, 'errNonNegative', 'Amount cannot be negative')}`,
        monthly: '—',
        semimonthly: '—',
        biweekly: '—',
        weekly: '—',
        hourly: '—',
      }
    }
    const rawHours = toNum(v.hours)
    // hours=0/负/非法时回退 40(年→小时换算的除数,防止 Infinity/负值)
    const hours = rawHours > 0 ? rawHours : 40
    // 先把输入归一到年度总额,再派生其他周期
    // 标准假设:每年 = 年,每月 = 年/12,半月 = 年/24,双周 = 年/26,周 = 年/52,小时 = 年/(52×每周工时)
    let annual: number
    switch (v.unit) {
      case 'monthly':
        annual = amount * 12
        break
      case 'semimonthly':
        annual = amount * 24
        break
      case 'biweekly':
        annual = amount * 26
        break
      case 'weekly':
        annual = amount * 52
        break
      case 'hourly':
        annual = amount * hours * 52
        break
      case 'annual':
      default:
        annual = amount
    }
    return {
      annual: fmtUSD(annual, 0),
      monthly: fmtUSD(annual / 12, 0),
      semimonthly: fmtUSD(annual / 24, 0),
      biweekly: fmtUSD(annual / 26, 0),
      weekly: fmtUSD(annual / 52, 0),
      hourly: fmtUSD(annual / (52 * hours), 2),
    }
  },
  chart: { kind: 'compare', title: 'Pay period ladder' },
  compare: (v) => {
    const amount = toNum(v.amount)
    const hours = toNum(v.hours) || 40
    if (!(amount > 0)) return null
    const perYear: Record<string, number> = { annual: 1, monthly: 12, semimonthly: 24, biweekly: 26, weekly: 52, hourly: 52 * hours }
    const annualized = amount * perYear[v.unit ?? 'annual']
    const rowsDef: [string, number][] = [
      ['Monthly', 12], ['Bi-weekly', 26], ['Weekly', 52], ['Hourly', 52 * hours],
    ]
    return {
      rows: rowsDef.map(([label, n]) => ({
        label,
        segments: [{ label: 'Per period', value: annualized / n, color: label === 'Hourly' ? 'var(--chart-teal)' : 'var(--chart-coral)' }],
      })),
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  note: '💵 Assumes 12 monthly pays, 24 semi-monthly pays, 26 bi-weekly pays, and 52 paid weeks/year. Overtime and bonuses are not included.',
})
