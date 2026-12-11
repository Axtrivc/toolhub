'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum } from '@/lib/format'
import { incomeTaxEstimatorL10n } from '@/lib/i18n/tools-l10n/income-tax-estimator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { ORDINARY_BRACKETS, STANDARD_DEDUCTION, SS_WAGE_BASE, bracketTax, toFiling, toTaxYear } from '@/lib/us-tax-tables'

const tui = makeRegistryTui({ 'income-tax-estimator': incomeTaxEstimatorL10n })

export const IncomeTaxEstimatorClient = makeCalculatorClient({
  slug: 'income-tax-estimator',
  l10n: incomeTaxEstimatorL10n,
  urlState: true,
  inputs: [
    { key: 'income', label: 'Annual income', suffix: '$', default: '75000' },
    { key: 'filing', label: 'Filing status', default: 'single', options: [
      { label: 'Single', value: 'single' },
      { label: 'Head of household', value: 'hoh' },
      { label: 'Married, filing jointly', value: 'married' },
    ]},
    // 2026 默认:2026 税年申报截止 2027-04-15;2027 供提前规划
    { key: 'year', label: 'Tax year', default: '2026', options: [
      { label: '2026', value: '2026' },
      { label: '2027', value: '2027' },
    ]},
  ],
  outputs: [
    { key: 'tax', label: 'Estimated federal tax', highlight: true },
    { key: 'effective', label: 'Effective rate' },
    { key: 'fica', label: 'Estimated FICA', sublabel: 'Social Security + Medicare' },
    { key: 'takehome', label: 'Estimated take-home', sublabel: 'After federal tax + FICA' },
  ],
  compute: (v, locale) => {
    const income = toNum(v.income)
    // 负收入:FICA 基数随收入取负会显示「负税」并虚增到手额,直接拦截
    if (income < 0) {
      return {
        tax: `⚠️ ${tui('income-tax-estimator', locale, 'errNonNegative', 'Income cannot be negative')}`,
        effective: '—',
        fica: '—',
        takehome: '—',
      }
    }
    // 美国联邦税档次 + 标准扣除额(单身/户主/已婚),见 lib/us-tax-tables.ts:
    // 2026 = IRS Rev. Proc. 2025-32(户主 32% 档起点 $201,750),2027 = Rev. Proc. 2026-35
    const year = toTaxYear(v.year, '2026')
    const filing = toFiling(v.filing)
    const taxable = Math.max(0, income - STANDARD_DEDUCTION[year][filing])
    const tax = bracketTax(taxable, ORDINARY_BRACKETS[year][filing])
    // FICA 估算(雇员侧):OASDI 6.2% + Medicare 1.45% = 7.65%,
    // OASDI 只对 ≤ SSA 工资基数(2026 $184,500 / 2027 $192,300)的部分征收,超出仅 1.45% Medicare;
    // 超 $200k 的 0.9% 附加税简化忽略
    const WAGE_BASE = SS_WAGE_BASE[year]
    const fica = Math.min(income, WAGE_BASE) * 0.0765 + Math.max(0, income - WAGE_BASE) * 0.0145
    const effective = income > 0 ? (tax / income) * 100 : 0
    return {
      tax: fmtUSD(tax, 0),
      effective: `${fmtNum(effective, 1)}%`,
      fica: fmtUSD(fica, 0),
      takehome: fmtUSD(income - tax - fica, 0),
    }
  },
  note: '📊 US federal brackets for 2026 (default — the return filed by April 15, 2027) or 2027, with the standard deduction applied (2026: $16,100 single / $24,150 head of household / $32,200 joint; 2027: $16,600 / $24,925 / $33,200). FICA estimated at 7.65% up to the Social Security wage base ($184,500 in 2026, $192,300 in 2027) (1.45% Medicare above; additional Medicare surtax ignored). Excludes state tax and credits. Estimate only.',
  chart: {
    title: 'Where Your Income Goes',
    centerLabel: 'Income',
    slices: [
      { valueKey: 'tax', label: 'Federal tax', color: 'var(--chart-ink)' },
      { valueKey: 'fica', label: 'FICA (Social Security + Medicare)', color: 'var(--chart-amber)' },
      { valueKey: 'takehome', label: 'Take-home pay', color: 'var(--chart-teal)' },
    ],
  },
})
