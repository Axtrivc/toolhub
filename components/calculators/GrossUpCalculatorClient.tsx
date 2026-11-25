'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { GrossUpCalculatorL10n } from '@/lib/i18n/tools-l10n/gross-up-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'gross-up-calculator': GrossUpCalculatorL10n })

// ───────────────────────────────────────────
// Gross-Up Calculator (净额反推税前)
// ───────────────────────────────────────────
export const GrossUpCalculatorClient = makeCalculatorClient({
  slug: 'gross-up-calculator',
  l10n: GrossUpCalculatorL10n,
  urlState: true,
  sample: { targetNet: '5000', rate: '29.65' },
  presets: [
    { label: 'Bonus: 22% + FICA 7.65%', values: { rate: '29.65' } },
    { label: 'High earner bonus: 37% + FICA', values: { rate: '44.65' } },
    { label: 'Simple 25%', values: { rate: '25' } },
  ],
  inputs: [
    { key: 'targetNet', label: 'Desired take-home (net)', suffix: '$', default: '5000', slider: { min: 100, max: 100000, step: 100 } },
    { key: 'rate', label: 'Combined tax rate', suffix: '%', default: '29.65', slider: { min: 0, max: 80, step: 0.05 } },
  ],
  outputs: [
    { key: 'gross', label: 'Gross to pay', highlight: true },
    { key: 'tax', label: 'Tax withheld at this rate' },
    { key: 'netCheck', label: 'Net lands at' },
    { key: 'multiplier', label: 'Cost per $1 of net' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tui('gross-up-calculator', locale, k, fb)
    const net = toNumStrict(v.targetNet)
    const rate = toNum(v.rate)
    if (!(net > 0) || rate <= 0 || rate >= 95) {
      return { gross: `⚠️ ${T('errInvalid', 'Net must be positive and the combined rate above 0 and below 95%')}`, tax: '—', netCheck: '—', multiplier: '—' }
    }
    const gross = net / (1 - rate / 100)
    const tax = gross - net
    return {
      gross: fmtUSD(gross),
      tax: fmtUSD(tax),
      netCheck: fmtUSD(gross - tax),
      multiplier: `${fmtNum(1 / (1 - rate / 100), 3)}×`,
    }
  },
  chart: {
    title: 'Net vs tax',
    centerLabel: 'Gross',
    slices: [
      { valueKey: 'netCheck', label: 'Net you keep', color: 'var(--chart-teal)' },
      { valueKey: 'tax', label: 'Tax withheld', color: 'var(--chart-ink)' },
    ],
  },
  note: '🎯 Bonus preset: 22% federal supplemental withholding + 7.65% FICA = 29.65%, the standard combo for US bonus checks under $1M (over $1M the supplemental rate is 37%). Add your state rate for a realistic total. Remember: withholding is not your final tax — the difference settles at filing.',
})
