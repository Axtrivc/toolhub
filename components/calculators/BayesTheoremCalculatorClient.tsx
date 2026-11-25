'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtPct, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { BayesTheoremCalculatorL10n } from '@/lib/i18n/tools-l10n/bayes-theorem-calculator'
import { f } from './batch31Calculators.shared'

// ── 贝叶斯定理计算器 ──
export const BayesTheoremCalculatorClient = makeCalculatorClient({
  slug: 'bayes-theorem-calculator',
  l10n: BayesTheoremCalculatorL10n,
  sample: { prior: '1', sens: '95', spec: '90' },
  urlState: true,
  inputs: [
    { key: 'prior', label: 'Prior (base rate)', suffix: '%', default: '1', slider: { min: 0.1, max: 50, step: 0.1 } },
    { key: 'sens', label: 'Sensitivity', suffix: '%', default: '95', slider: { min: 50, max: 100, step: 0.5 } },
    { key: 'spec', label: 'Specificity', suffix: '%', default: '90', slider: { min: 50, max: 100, step: 0.5 } },
  ],
  outputs: [
    { key: 'posterior', label: 'P(disease | positive)', highlight: true },
    { key: 'rate', label: 'What a positive means' },
    { key: 'tp', label: 'True positives', sublabel: 'per 10,000 tested' },
    { key: 'fp', label: 'False positives', sublabel: 'per 10,000 tested' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(BayesTheoremCalculatorL10n, locale, k, fb)
    const prior = toNumStrict(v.prior)
    const sens = toNumStrict(v.sens)
    const spec = toNumStrict(v.spec)
    const blank = { rate: '—', tp: '—', fp: '—' }
    if (isNaN(prior) || isNaN(sens) || isNaN(spec) || prior <= 0 || prior > 100 || sens < 0 || sens > 100 || spec < 0 || spec > 100) {
      return { posterior: `⚠️ ${L('errInput', 'Prior 0-100% (above 0), sensitivity and specificity 0-100%')}`, ...blank }
    }
    const p = prior / 100, s = sens / 100, t = spec / 100
    const pPos = s * p + (1 - t) * (1 - p)
    if (pPos === 0) {
      return { posterior: `⚠️ ${L('errZero', 'This test never returns a positive result')}`, ...blank }
    }
    const post = (s * p) / pPos
    const oneIn = 1 / post
    return {
      posterior: fmtPct(post * 100, 2),
      rate: `${L('ratePrefix', '1 in')} ${f(oneIn, 1)} ${L('rateSuffix', 'positives is a true positive')}`,
      tp: `${Math.round(s * p * 10000)}`,
      fp: `${Math.round((1 - t) * (1 - p) * 10000)}`,
    }
  },
  chart: {
    title: 'What a positive result is made of (per 10,000)',
    slices: [
      { valueKey: 'tp', label: 'True positives', color: 'var(--chart-teal)' },
      { valueKey: 'fp', label: 'False positives', color: 'var(--chart-ink)' },
    ],
    centerLabel: 'Positive tests',
  },
  presets: [
    { label: 'Rare disease screen: 1%, 95%, 90%', values: { prior: '1', sens: '95', spec: '90' } },
    { label: 'Common condition: 10%, 95%, 90%', values: { prior: '10', sens: '95', spec: '90' } },
    { label: 'Near-perfect test: 1%, 99%, 99%', values: { prior: '1', sens: '99', spec: '99' } },
  ],
  note: '🩺 Posterior = sensitivity × prior ÷ P(positive). With a 1% base rate, 95% sensitivity and 90% specificity, a positive still means only ~8.8% chance of disease — the false positives from the 9,900 healthy people swamp the 95 true catches. That gap is the base-rate fallacy; rarer conditions make it worse, better specificity (not sensitivity) fixes it.',
})
