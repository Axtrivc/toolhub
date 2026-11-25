'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum, toNumStrict } from '@/lib/format'
import { RentalPropertyCalculatorL10n } from '@/lib/i18n/tools-l10n/rental-property-calculator'
import { amortPayment } from './batch21Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'rental-property-calculator': RentalPropertyCalculatorL10n })

// ───────────────────────────────────────────
// Rental Property Calculator(租房投资)
// ───────────────────────────────────────────
export const RentalPropertyCalculatorClient = makeCalculatorClient({
  slug: 'rental-property-calculator',
  l10n: RentalPropertyCalculatorL10n,
  inputs: [
    { key: 'price', label: 'Purchase price', suffix: '$', default: '300000', slider: { min: 50000, max: 2000000, step: 5000 } },
    { key: 'downPct', label: 'Down payment', suffix: '%', default: '25', slider: { min: 0, max: 100, step: 1 } },
    { key: 'rate', label: 'Interest rate', suffix: '%', default: '6.8', slider: { min: 2, max: 12, step: 0.1 } },
    { key: 'years', label: 'Loan term', default: '30', options: [
      { label: '15 years', value: '15' },
      { label: '20 years', value: '20' },
      { label: '30 years', value: '30' },
    ]},
    { key: 'rent', label: 'Monthly rent', suffix: '$', default: '2200', slider: { min: 300, max: 12000, step: 25 } },
    { key: 'vacancyPct', label: 'Vacancy allowance', suffix: '%', default: '5', slider: { min: 0, max: 15, step: 1 } },
    { key: 'opexMonthly', label: 'Operating expenses', suffix: '$/mo', default: '450', slider: { min: 0, max: 3000, step: 25 } },
    { key: 'extraCash', label: 'Cash beyond down payment', suffix: '$', default: '6000', slider: { min: 0, max: 100000, step: 500 } },
  ],
  outputs: [
    { key: 'monthlyCashflow', label: 'Monthly cash flow', highlight: true },
    { key: 'annualCashflow', label: 'Annual cash flow' },
    { key: 'noi', label: 'Net operating income (NOI)' },
    { key: 'capRate', label: 'Cap rate' },
    { key: 'cashOnCash', label: 'Cash-on-cash return' },
    { key: 'onePercent', label: '1% rule' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('rental-property-calculator', locale, key, fb)
    const price = toNumStrict(v.price)
    const downPct = toNum(v.downPct)
    const rate = toNum(v.rate)
    const years = Math.round(toNum(v.years))
    const rent = toNum(v.rent)
    const vacancyPct = toNum(v.vacancyPct)
    const opex = toNum(v.opexMonthly)
    const extraCash = toNum(v.extraCash)
    if (!(price > 0) || downPct < 0 || downPct > 100 || !(rate >= 0) || !(years > 0)
      || rent < 0 || vacancyPct < 0 || vacancyPct > 100 || opex < 0 || extraCash < 0) {
      return {
        monthlyCashflow: `⚠️ ${T('errInvalid', 'Enter a positive price and rent, valid percentages')}`,
        annualCashflow: '—', noi: '—', capRate: '—', cashOnCash: '—', onePercent: '—',
        _debt: '—', _opex: '—', _vac: '—', _cf: '—',
      }
    }
    const goi = rent * 12 * (1 - vacancyPct / 100)
    const noi = goi - opex * 12
    const loan = price * (1 - downPct / 100)
    const payment = amortPayment(loan, rate, years * 12)
    const annualCF = noi - payment * 12
    const cashInvested = (price * downPct) / 100 + extraCash
    const cap = (noi / price) * 100
    const coc = cashInvested > 0 ? (annualCF / cashInvested) * 100 : NaN
    const rentPct = (rent / price) * 100
    return {
      monthlyCashflow: fmtUSD(annualCF / 12, 2),
      annualCashflow: fmtUSD(annualCF, 0),
      noi: fmtUSD(noi, 0),
      capRate: `${fmtNum(cap, 2)}%`,
      cashOnCash: cashInvested > 0 ? `${fmtNum(coc, 2)}%` : '—',
      onePercent: rentPct >= 1
        ? `✅ ${T('passRule', 'Passes at ')}${fmtNum(rentPct, 2)}%`
        : `⚠️ ${fmtNum(rentPct, 2)}% ${T('failRule', 'of price — below the 1% rule')}`,
      _debt: fmtUSD(payment * 12, 2),
      _opex: fmtUSD(opex * 12, 2),
      _vac: fmtUSD((rent * 12 * vacancyPct) / 100, 2),
      _cf: annualCF > 0 ? fmtUSD(annualCF, 2) : '0',
    }
  },
  presets: [
    { label: 'Midwest duplex', values: { price: '220000', downPct: '25', rate: '6.8', years: '30', rent: '2400', vacancyPct: '5', opexMonthly: '500', extraCash: '6000' } },
    { label: 'Sunbelt SFR', values: { price: '380000', downPct: '25', rate: '6.8', years: '30', rent: '2400', vacancyPct: '7', opexMonthly: '550', extraCash: '8000' } },
    { label: 'All-cash purchase', values: { price: '300000', downPct: '100', rate: '6.8', years: '30', rent: '2200', vacancyPct: '5', opexMonthly: '450', extraCash: '6000' } },
  ],
  chart: {
    title: 'Where a year of rent goes',
    slices: [
      { valueKey: '_debt', label: 'Debt service', color: 'var(--chart-coral)' },
      { valueKey: '_opex', label: 'Operating expenses', color: 'var(--chart-amber)' },
      { valueKey: '_vac', label: 'Vacancy loss', color: 'var(--chart-ink)' },
      { valueKey: '_cf', label: 'Cash flow', color: 'var(--chart-teal)' },
    ],
    centerLabel: 'Year of rent',
  },
  note: '🏘️ The 1% rule (rent ≥ 1% of price) is a 30-second screen, not a verdict — this deal shows 0.73% and can still work. Cap rate measures the asset before financing; cash-on-cash measures your actual leverage. Veterans budget 40-50% of rent for all expenses (the 50% rule) before counting the mortgage.',
})
