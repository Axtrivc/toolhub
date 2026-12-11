'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum, toNumStrict } from '@/lib/format'
import { HouseAffordabilityCalculatorL10n } from '@/lib/i18n/tools-l10n/mortgage-affordability-calculator'
import { amortFactor } from './batch21Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'mortgage-affordability-calculator': HouseAffordabilityCalculatorL10n })

// ───────────────────────────────────────────
// House Affordability Calculator(可负担房价)
// ───────────────────────────────────────────
export const HouseAffordabilityCalculatorClient = makeCalculatorClient({
  slug: 'mortgage-affordability-calculator',
  l10n: HouseAffordabilityCalculatorL10n,
  urlState: true,
  allowCompare: true,
  inputs: [
    { key: 'income', label: 'Annual gross income', suffix: '$', default: '84000', slider: { min: 20000, max: 400000, step: 1000 } },
    { key: 'debts', label: 'Monthly debt payments', suffix: '$', default: '650', slider: { min: 0, max: 5000, step: 25 } },
    { key: 'down', label: 'Down payment', suffix: '$', default: '40000', slider: { min: 0, max: 400000, step: 2500 } },
    { key: 'rate', label: 'Interest rate', suffix: '%', default: '7.2', slider: { min: 2, max: 12, step: 0.05 } },
    { key: 'years', label: 'Loan term', default: '30', options: [
      { label: '15 years', value: '15' },
      { label: '20 years', value: '20' },
      { label: '30 years', value: '30' },
    ]},
    { key: 'taxRate', label: 'Property tax rate', suffix: '%/yr', default: '1.1', slider: { min: 0, max: 3.5, step: 0.05 } },
    { key: 'insurance', label: 'Home insurance', suffix: '$/yr', default: '1800', slider: { min: 0, max: 8000, step: 100 } },
    { key: 'hoa', label: 'HOA fees', suffix: '$/mo', default: '0', slider: { min: 0, max: 800, step: 10 } },
  ],
  outputs: [
    { key: 'homePrice', label: 'Maximum home price', highlight: true },
    { key: 'loanAmount', label: 'Mortgage loan amount' },
    { key: 'monthlyPITI', label: 'Total monthly payment (PITI)' },
    { key: 'limitingRule', label: 'Limited by' },
    { key: 'backDTI', label: 'Back-end DTI at this price' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('mortgage-affordability-calculator', locale, key, fb)
    const income = toNumStrict(v.income)
    const down = toNum(v.down)
    const rate = toNum(v.rate)
    const years = toNum(v.years)
    const taxRate = toNum(v.taxRate)
    const insurance = toNum(v.insurance)
    const hoa = toNum(v.hoa)
    const debts = toNum(v.debts)
    if (!(income > 0) || down < 0 || !(rate >= 0) || !(years > 0) || taxRate < 0 || insurance < 0 || hoa < 0 || debts < 0) {
      return {
        homePrice: `⚠️ ${T('errInvalid', 'Enter a positive income and non-negative other values')}`,
        loanAmount: '—', monthlyPITI: '—', limitingRule: '—', backDTI: '—',
        _pi: '—', _tax: '—', _ins: '—', _hoa: '—',
      }
    }
    const gross = income / 12
    const front = 0.28 * gross
    const back = 0.36 * gross - debts
    const budget = Math.min(front, back)
    if (budget <= 0) {
      return {
        homePrice: `⚠️ ${T('errDebtHeavy', 'Your monthly debts already exceed the 36% back-end budget')}`,
        loanAmount: '—', monthlyPITI: '—', limitingRule: '—', backDTI: '—',
        _pi: '—', _tax: '—', _ins: '—', _hoa: '—',
      }
    }
    const f = amortFactor(rate, Math.round(years) * 12)
    const t = taxRate / 100 / 12 // 房产税按房价年税率 → 月
    // 解 budget = P·f + (P+down)·t + ins/12 + hoa → P
    const P = (budget - hoa - insurance / 12 - t * down) / (f + t)
    if (P <= 0) {
      return {
        homePrice: `⚠️ ${T('errPitiHeavy', 'Taxes, insurance and HOA already consume the housing budget')}`,
        loanAmount: '—', monthlyPITI: '—', limitingRule: '—', backDTI: '—',
        _pi: '—', _tax: '—', _ins: '—', _hoa: '—',
      }
    }
    const price = P + down
    const pi = P * f
    return {
      homePrice: fmtUSD(price, 0),
      loanAmount: fmtUSD(P, 0),
      monthlyPITI: fmtUSD(budget, 0),
      limitingRule: back < front ? T('limitBack', 'Back-end 36% rule (housing + debts)') : T('limitFront', 'Front-end 28% rule (housing only)'),
      backDTI: `${fmtNum(((budget + debts) / gross) * 100, 1)}%`,
      // donut 隐藏分量
      _pi: fmtUSD(pi, 2),
      _tax: fmtUSD(price * t, 2),
      _ins: fmtUSD(insurance / 12, 2),
      _hoa: fmtUSD(hoa, 2),
    }
  },
  presets: [
    { label: 'First-time buyer ($70k, no debts)', values: { income: '70000', debts: '0', down: '15000', rate: '6.9', years: '30', taxRate: '1.0', insurance: '1600', hoa: '0' } },
    { label: 'Dual income ($140k, car loans)', values: { income: '140000', debts: '900', down: '80000', rate: '6.4', years: '30', taxRate: '1.2', insurance: '2200', hoa: '0' } },
    { label: 'Debt-heavy ($85k, $1,500/mo)', values: { income: '85000', debts: '1500', down: '20000', rate: '6.6', years: '30', taxRate: '1.1', insurance: '1800', hoa: '0' } },
  ],
  chart: {
    title: 'Where the monthly payment goes',
    slices: [
      { valueKey: '_pi', label: 'Principal & interest', color: 'var(--chart-coral)' },
      { valueKey: '_tax', label: 'Property tax', color: 'var(--chart-amber)' },
      { valueKey: '_ins', label: 'Insurance', color: 'var(--chart-teal)' },
      { valueKey: '_hoa', label: 'HOA', color: 'var(--chart-rust)' },
    ],
    centerLabel: 'PITI',
  },
  note: '🏠 Lenders screen housing at 28% of gross income (front-end) and housing + debts at 36% (back-end) — your maximum price is set by whichever is tighter. FHA stretches to 43%+ with mortgage insurance. This estimate includes tax, insurance and HOA in the payment, as real underwriting does. Default rate ≈ Freddie Mac PMMS 30-year fixed average (7.23% as of Dec 10, 2026; checked 2026-12).',
})
