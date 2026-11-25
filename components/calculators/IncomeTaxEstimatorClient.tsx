'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum } from '@/lib/format'
import { incomeTaxEstimatorL10n } from '@/lib/i18n/tools-l10n/income-tax-estimator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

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
    // 2026 美国联邦税档次(单身/户主/已婚,IRS Rev. Proc. 2025-32)
    // 每档语义:[该档下限, 税率];最后一档无上限(适用于"下限"以上的全部收入)
    const brackets = v.filing === 'married'
      ? [[0, 0.10], [24800, 0.12], [100800, 0.22], [211400, 0.24], [403550, 0.32], [512450, 0.35], [768700, 0.37]]
      : v.filing === 'hoh'
        ? [[0, 0.10], [17700, 0.12], [67450, 0.22], [105700, 0.24], [201775, 0.32], [256200, 0.35], [640600, 0.37]]
        : [[0, 0.10], [12400, 0.12], [50400, 0.22], [105700, 0.24], [201775, 0.32], [256225, 0.35], [640600, 0.37]]
    // 先扣标准扣除额(2026:单身 $16,100 / 户主 $24,150 / 已婚联合 $32,200)再套边际档
    const stdDeduction = v.filing === 'married' ? 32200 : v.filing === 'hoh' ? 24150 : 16100
    const taxable = Math.max(0, income - stdDeduction)
    let tax = 0
    for (let i = 0; i < brackets.length; i++) {
      const low = brackets[i][0] as number
      const rate = brackets[i][1] as number
      const high = i + 1 < brackets.length ? (brackets[i + 1][0] as number) : Infinity
      if (taxable > low) {
        // 本档应税额 = min(taxable, high) - low(末档 high=Infinity)
        tax += (Math.min(taxable, high) - low) * rate
      } else {
        break
      }
    }
    // FICA 估算(雇员侧):OASDI 6.2% + Medicare 1.45% = 7.65%,
    // OASDI 只对 ≤ 2026 SSA 工资基数($184,500)的部分征收,超出仅 1.45% Medicare;
    // 超 $200k 的 0.9% 附加税简化忽略
    const WAGE_BASE = 184500
    const fica = Math.min(income, WAGE_BASE) * 0.0765 + Math.max(0, income - WAGE_BASE) * 0.0145
    const effective = income > 0 ? (tax / income) * 100 : 0
    return {
      tax: fmtUSD(tax, 0),
      effective: `${fmtNum(effective, 1)}%`,
      fica: fmtUSD(fica, 0),
      takehome: fmtUSD(income - tax - fica, 0),
    }
  },
  note: '📊 US 2026 federal brackets with standard deduction applied ($16,100 single / $24,150 head of household / $32,200 joint). FICA estimated at 7.65% up to the $184,500 Social Security wage base (1.45% Medicare above; additional Medicare surtax ignored). Excludes state tax and credits. Estimate only.',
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
