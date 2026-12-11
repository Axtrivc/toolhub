'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { TakeHomePayCalculatorL10n } from '@/lib/i18n/tools-l10n/take-home-pay-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { ORDINARY_BRACKETS, STANDARD_DEDUCTION, SS_WAGE_BASE, bracketTax, toTaxYear } from '@/lib/us-tax-tables'

const tui = makeRegistryTui({ 'take-home-pay-calculator': TakeHomePayCalculatorL10n })

// ── 税后到手工资估算 ──
export const TakeHomePayCalculatorClient = makeCalculatorClient({
  slug: 'take-home-pay-calculator',
  l10n: TakeHomePayCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'gross', label: 'Annual gross salary', suffix: '$', default: '75000', slider: { min: 10000, max: 500000, step: 5000 } },
    { key: 'filing', label: 'Filing status', default: 'single', options: [
      { label: 'Single', value: 'single' },
      { label: 'Married filing jointly', value: 'married' },
    ]},
    // 2027 = 当年工资单口径(默认);2026 = 2027 年 4 月申报的上一税年
    { key: 'year', label: 'Tax year', default: '2027', options: [
      { label: '2027', value: '2027' },
      { label: '2026', value: '2026' },
    ]},
    { key: 'preTaxPct', label: '401(k)/pre-tax %', suffix: '%', default: '6', slider: { min: 0, max: 30, step: 1 } },
    { key: 'premiums', label: 'Health premiums/year', suffix: '$', default: '2000', slider: { min: 0, max: 15000, step: 250 } },
  ],
  outputs: [
    { key: 'annualNet', label: 'Estimated annual net', highlight: true },
    { key: 'perPaycheck', label: 'Per biweekly paycheck' },
    { key: 'fica', label: 'FICA (SS + Medicare)' },
    { key: 'fedTax', label: 'Federal income tax est.' },
  ],
  compute: (v, locale) => {
    const gross = toNumStrict(v.gross)
    if (isNaN(gross) || gross < 0) {
      return { annualNet: `⚠️ ${tui('take-home-pay-calculator', locale, 'errInvalidSalary', 'Enter a valid salary')}`, perPaycheck: '—', fica: '—', fedTax: '—' }
    }
    // 简化模型:standard deduction → brackets;FICA 固定税率
    // 税表见 lib/us-tax-tables.ts(2026: Rev. Proc. 2025-32;2027: Rev. Proc. 2026-35)
    const year = toTaxYear(v.year)
    const filing = v.filing === 'married' ? 'married' : 'single'
    const stdDeduction = STANDARD_DEDUCTION[year][filing]
    const preTaxPct = Math.min(Math.max(toNum(v.preTaxPct), 0), 100)
    const premiums = Math.max(toNum(v.premiums), 0)
    const preTax401k = gross * (preTaxPct / 100)
    const taxableIncome = Math.max(0, gross - stdDeduction - preTax401k - premiums)
    const fed = bracketTax(taxableIncome, ORDINARY_BRACKETS[year][filing])
    // FICA:SS 工资基数 2027 $192,300 / 2026 $184,500(SSA),Medicare 无上限。
    // 税前健康保费(Section 125)依法不计入 FICA 工资,401(k) 则照计
    // (与页面公式区一致;曾按全额 gross 计 FICA,多算 7.65% × 保费)
    const ficaWages = Math.max(0, gross - premiums)
    const ssWages = Math.min(ficaWages, SS_WAGE_BASE[year])
    const fica = ssWages * 0.062 + ficaWages * 0.0145
    const net = gross - preTax401k - premiums - fed - fica
    return {
      annualNet: fmtUSD(net),
      perPaycheck: fmtUSD(net / 26),
      fica: fmtUSD(fica),
      fedTax: fmtUSD(fed),
    }
  },
  chart: {
    title: 'Where your salary goes',
    slices: [
      { valueKey: 'annualNet', label: 'Take-home pay', color: 'var(--chart-teal)' },
      { valueKey: 'fedTax', label: 'Federal income tax', color: 'var(--chart-ink)' },
      { valueKey: 'fica', label: 'FICA (SS + Medicare)', color: 'var(--chart-amber)' },
    ],
    centerLabel: 'Gross',
  },
  note: '🇺🇸 Simplified estimate using IRS 2027 brackets (default, for 2027 paychecks) or 2026 (the return filed by April 15, 2027): standard deduction only ($16,600 single / $33,200 joint in 2027; $16,100 / $32,200 in 2026), no state tax, credits, or supplemental withholding — actual paychecks vary. FICA uses exact statutory rates (6.2% SS up to the wage base — $192,300 in 2027, $184,500 in 2026 — and 1.45% Medicare).',
})
