'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { TakeHomePayCalculatorL10n } from '@/lib/i18n/tools-l10n/take-home-pay-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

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
    // 简化模型(2025 口径):standard deduction → brackets;FICA 固定税率
    const stdDeduction = v.filing === 'married' ? 30000 : 15000
    const preTaxPct = Math.min(Math.max(toNum(v.preTaxPct), 0), 100)
    const premiums = Math.max(toNum(v.premiums), 0)
    const preTax401k = gross * (preTaxPct / 100)
    const taxableIncome = Math.max(0, gross - stdDeduction - preTax401k - premiums)
    const bracketsSingle: [number, number][] = [[11925, 0.1], [48475, 0.12], [103350, 0.22], [197300, 0.24], [250525, 0.32], [626350, 0.35], [Infinity, 0.37]]
    const bracketsMarried: [number, number][] = [[23850, 0.1], [96950, 0.12], [206700, 0.22], [394600, 0.24], [501050, 0.32], [751600, 0.35], [Infinity, 0.37]]
    const brackets = v.filing === 'married' ? bracketsMarried : bracketsSingle
    let fed = 0
    let prev = 0
    for (const [cap, rate] of brackets) {
      if (taxableIncome > prev) {
        fed += (Math.min(taxableIncome, cap) - prev) * rate
        prev = cap
      } else break
    }
    // FICA:SS 上限 176,100(2025),Medicare 无上限。
    // 税前健康保费(Section 125)依法不计入 FICA 工资,401(k) 则照计
    // (与页面公式区一致;曾按全额 gross 计 FICA,多算 7.65% × 保费)
    const ficaWages = Math.max(0, gross - premiums)
    const ssWages = Math.min(ficaWages, 176100)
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
  note: '🇺🇸 Simplified estimate: standard deduction only, no state tax, credits, or supplemental withholding — actual paychecks vary. FICA uses exact statutory rates (6.2% SS up to the wage base, 1.45% Medicare).',
})
