'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNumStrict } from '@/lib/format'
import { RentBudgetCalculatorL10n } from '@/lib/i18n/tools-l10n/rent-budget-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'rent-budget-calculator': RentBudgetCalculatorL10n })

// ── 房租预算计算器 ──
export const RentBudgetCalculatorClient = makeCalculatorClient({
  slug: 'rent-budget-calculator',
  l10n: RentBudgetCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'income', label: 'Monthly income', suffix: '$', default: '6000', slider: { min: 1000, max: 30000, step: 100 } },
    { key: 'basis', label: 'Income basis', default: 'gross', options: [
      { label: 'Gross (before tax)', value: 'gross' },
      { label: 'Net (after tax)', value: 'net' },
    ]},
  ],
  outputs: [
    { key: 'rent30', label: 'Rent cap, 30% rule', highlight: true, sublabel: 'On the income basis chosen' },
    { key: 'rentCap50', label: 'Needs bucket (50/30/20)', sublabel: 'Rent shares this bucket with other needs' },
    { key: 'wants30', label: 'Wants (30%)' },
    { key: 'savings20', label: 'Savings (20%)' },
    { key: 'annualRent', label: 'Annual rent total' },
  ],
  compute: (v, locale) => {
    const income = toNumStrict(v.income)
    if (isNaN(income) || income <= 0) {
      return {
        rent30: `⚠️ ${tui('rent-budget-calculator', locale, 'errInvalid', 'Enter a positive monthly income')}`,
        rentCap50: '—', wants30: '—', savings20: '—', annualRent: '—',
      }
    }
    // 30% 规则按所选口径;50/30/20 按税后(选 gross 时按 ~22% 有效税率折算)
    const net = v.basis === 'net' ? income : income * 0.78
    const rent30 = income * 0.3
    return {
      rent30: fmtUSD(rent30, 0),
      rentCap50: fmtUSD(net * 0.5, 0),
      wants30: fmtUSD(net * 0.3, 0),
      savings20: fmtUSD(net * 0.2, 0),
      annualRent: fmtUSD(rent30 * 12, 0),
    }
  },
  chart: {
    title: '50/30/20 budget split',
    slices: [
      { valueKey: 'rentCap50', label: 'Needs 50%', color: 'var(--chart-coral)' },
      { valueKey: 'wants30', label: 'Wants 30%', color: 'var(--chart-amber)' },
      { valueKey: 'savings20', label: 'Savings 20%', color: 'var(--chart-teal)' },
    ],
    centerLabel: 'After-tax income',
  },
  note: '🏠 The 30% rule is traditionally applied to gross income; 50/30/20 works on after-tax (choosing "gross" estimates net at ~22% effective tax). Utilities, renter insurance, and commuting also live in the needs bucket — fill the whole bucket before signing.',
})
