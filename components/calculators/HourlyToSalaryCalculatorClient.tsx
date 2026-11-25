'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { hourlyToSalaryCalculatorL10n } from '@/lib/i18n/tools-l10n/hourly-to-salary-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'hourly-to-salary-calculator': hourlyToSalaryCalculatorL10n })

export const HourlyToSalaryCalculatorClient = makeCalculatorClient({
  slug: 'hourly-to-salary-calculator',
  l10n: hourlyToSalaryCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'hourly', label: 'Hourly wage', suffix: '$/hr', default: '25', slider: { min: 5, max: 200, step: 0.5 } },
    { key: 'hours', label: 'Hours per week', default: '40', slider: { min: 1, max: 80, step: 1 } },
  ],
  outputs: [
    { key: 'annual', label: 'Annual salary', highlight: true },
    { key: 'monthly', label: 'Monthly' },
    { key: 'weekly', label: 'Weekly' },
    { key: 'daily', label: 'Daily (8hr)' },
  ],
  compute: (v, locale) => {
    const hourly = toNum(v.hourly)
    const hours = toNum(v.hours)
    // 负时薪/负工时会输出负年薪、负周薪,与同文件 roi/cc-payoff 一致拦截
    if (hourly < 0 || hours < 0) {
      return {
        annual: `⚠️ ${tui('hourly-to-salary-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`,
        monthly: '—',
        weekly: '—',
        daily: '—',
      }
    }
    const weekly = hourly * hours
    const annual = weekly * 52
    return {
      annual: fmtUSD(annual, 0),
      monthly: fmtUSD(annual / 12, 0),
      weekly: fmtUSD(weekly),
      daily: fmtUSD(hourly * 8),
    }
  },
  presets: [
    { label: 'Part-time 20 h', values: { hours: '20' } },
    { label: 'Full-time 40 h', values: { hours: '40' } },
    { label: 'Busy season 55 h', values: { hours: '55' } },
  ],
  chart: { kind: 'compare', title: 'Your week (168 h)' },
  compare: (v) => {
    const h = toNum(v.hours)
    if (!(h >= 0) || h > 168) return null
    return {
      rows: [
        { label: 'One week', segments: [
          { label: 'At work', value: h, color: 'var(--chart-coral)' },
          { label: 'Everything else', value: 168 - h, color: 'var(--chart-pale)' },
        ] },
      ],
      formatTotal: (n) => `${Math.round(n)} h`,
    }
  },
  note: '💵 Assumes 52 paid weeks/year. Adjust hours for part-time or overtime.',
})
