'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum, toNumStrict } from '@/lib/format'
import { PropertyTaxCalculatorL10n } from '@/lib/i18n/tools-l10n/property-tax-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'property-tax-calculator': PropertyTaxCalculatorL10n })

// ───────────────────────────────────────────
// Property Tax Calculator(房产税)
// ───────────────────────────────────────────
export const PropertyTaxCalculatorClient = makeCalculatorClient({
  slug: 'property-tax-calculator',
  l10n: PropertyTaxCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'marketValue', label: 'Market value', suffix: '$', default: '400000', slider: { min: 50000, max: 2000000, step: 5000 } },
    { key: 'ratio', label: 'Assessment ratio', suffix: '%', default: '80', slider: { min: 0, max: 100, step: 1 } },
    { key: 'millage', label: 'Millage rate', suffix: 'mills', default: '20', slider: { min: 0, max: 300, step: 0.1 } },
    { key: 'exemption', label: 'Exemptions', suffix: '$', default: '0', slider: { min: 0, max: 100000, step: 500 } },
  ],
  outputs: [
    { key: 'annualTax', label: 'Annual property tax', highlight: true },
    { key: 'monthlyTax', label: 'Monthly escrow amount' },
    { key: 'assessedValue', label: 'Assessed value' },
    { key: 'effectiveRate', label: 'Effective tax rate' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('property-tax-calculator', locale, key, fb)
    const mv = toNumStrict(v.marketValue)
    const ratio = toNum(v.ratio)
    const millage = toNum(v.millage)
    const exemption = toNum(v.exemption)
    if (!(mv > 0) || ratio < 0 || ratio > 100 || millage < 0 || exemption < 0) {
      return {
        annualTax: `⚠️ ${T('errInvalid', 'Enter a positive value, ratio 0-100, non-negative mills')}`,
        monthlyTax: '—', assessedValue: '—', effectiveRate: '—',
      }
    }
    const assessed = Math.max(0, (mv * ratio) / 100 - exemption)
    const annual = (assessed * millage) / 1000
    return {
      annualTax: fmtUSD(annual, 2),
      monthlyTax: fmtUSD(annual / 12, 2),
      assessedValue: fmtUSD(assessed, 0),
      effectiveRate: `${fmtNum((annual / mv) * 100, 3)}%`,
    }
  },
  presets: [
    { label: 'US median (~1.1%)', values: { marketValue: '400000', ratio: '100', millage: '11', exemption: '0' } },
    { label: 'High-tax state (~2.2%)', values: { marketValue: '400000', ratio: '100', millage: '22', exemption: '0' } },
    { label: 'Assessment gap (60% × 30 mills)', values: { marketValue: '400000', ratio: '60', millage: '30', exemption: '0' } },
    { label: 'With $50k homestead exemption', values: { marketValue: '400000', ratio: '80', millage: '20', exemption: '50000' } },
    { label: 'South Carolina (4% × 250 mills)', values: { marketValue: '400000', ratio: '4', millage: '250', exemption: '0' } },
  ],
  note: '🏛️ One mill = $1 of tax per $1,000 of assessed value, so 20 mills on a $320,000 assessment = $6,400/yr. Many states assess below market (e.g., 80%) — your county assessor publishes both the ratio and the millage. Buying at a higher price can trigger reassessment to your purchase price; caps like California Prop 13 or Florida Save Our Homes shield long-time owners, not buyers.',
})
