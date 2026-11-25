'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { downPaymentCalculatorL10n } from '@/lib/i18n/tools-l10n/down-payment-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'down-payment-calculator': downPaymentCalculatorL10n })

export const DownPaymentCalculatorClient = makeCalculatorClient({
  slug: 'down-payment-calculator',
  l10n: downPaymentCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'price', label: 'Home price', suffix: '$', default: '400000', slider: { min: 10000, max: 2000000, step: 10000 } },
    { key: 'down', label: 'Down payment', suffix: '%', default: '20', slider: { min: 0, max: 50, step: 1 } },
  ],
  outputs: [
    { key: 'amount', label: 'Down payment amount', highlight: true },
    { key: 'loan', label: 'Loan amount' },
    { key: 'pmi', label: 'PMI required?' },
  ],
  compute: (v, locale) => {
    const price = toNum(v.price)
    const pct = toNum(v.down) / 100
    const T = (key: string, fb: string) => tui('down-payment-calculator', locale, key, fb)
    // 首付比例须在 0-100%、房价非负:负值会输出负首付额/负贷款
    if (pct > 1) {
      return {
        amount: `⚠️ ${T('errDownOver100', 'Down payment cannot exceed 100%')}`,
        loan: '—',
        pmi: '—',
      }
    }
    if (price < 0 || pct < 0) {
      return {
        amount: `⚠️ ${T('errNonNegative', 'Values cannot be negative')}`,
        loan: '—',
        pmi: '—',
      }
    }
    const amount = price * pct
    return {
      amount: fmtUSD(amount),
      loan: fmtUSD(price - amount),
      pmi: pct >= 0.2 ? T('pmiNo', 'No (20%+ down)') : T('pmiYes', 'Yes (under 20%)'),
    }
  },
  presets: [
    { label: 'FHA 3.5%', values: { down: '3.5' } },
    { label: 'Conventional 10%', values: { down: '10' } },
    { label: '20% (no PMI)', values: { down: '20' } },
  ],
  chart: { kind: 'compare', title: 'Home price split' },
  compare: (v) => {
    const price = toNum(v.price), pct = toNum(v.down) / 100
    if (!(price >= 0) || !(pct >= 0) || pct > 1) return null
    const downAmt = price * pct
    return {
      rows: [
        { label: 'Home price', segments: [
          { label: 'Down payment', value: downAmt, color: 'var(--chart-coral)' },
          { label: 'Loan amount', value: price - downAmt, color: 'var(--chart-muted)' },
        ] },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  note: '🏠 Under 20% down usually requires PMI ($50-300/month). 20%+ avoids this cost entirely.',
})
