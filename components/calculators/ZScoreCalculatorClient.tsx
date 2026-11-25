'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtPct, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { ZScoreCalculatorL10n } from '@/lib/i18n/tools-l10n/z-score-calculator'
import { f } from './batch31Calculators.shared'

/** 标准正态 CDF —— Abramowitz & Stegun 26.2.17 有理近似,|误差| < 7.5e-8 */
function normCdf(z: number): number {
  const b1 = 0.319381530, b2 = -0.356563782, b3 = 1.781477937, b4 = -1.821255978, b5 = 1.330274429
  const pdf = (x: number) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI)
  const poly = (x: number) => {
    const t = 1 / (1 + 0.2316419 * x)
    return pdf(x) * ((((b5 * t + b4) * t + b3) * t + b2) * t + b1) * t
  }
  return z >= 0 ? 1 - poly(z) : poly(-z)
}

// ── Z 分数计算器 ──
export const ZScoreCalculatorClient = makeCalculatorClient({
  slug: 'z-score-calculator',
  l10n: ZScoreCalculatorL10n,
  sample: { mode: 'x2z', x: '130', z: '2', mu: '100', sigma: '15' },
  urlState: true,
  inputs: [
    { key: 'mode', label: 'Direction', default: 'x2z', options: [
      // 短标签:移动端两等分胶囊放不下 "x → z (standardize)"(截断成省略号)
      { label: 'x → z', value: 'x2z' },
      { label: 'z → x', value: 'z2x' },
    ]},
    { key: 'x', label: 'Raw score x', default: '130', slider: { min: 40, max: 160, step: 1 } },
    { key: 'z', label: 'Z score', default: '2', slider: { min: -4, max: 4, step: 0.05 } },
    { key: 'mu', label: 'Mean μ', default: '100', slider: { min: 0, max: 200, step: 1 } },
    { key: 'sigma', label: 'Std. deviation σ', default: '15', slider: { min: 0.5, max: 100, step: 0.5 } },
  ],
  outputs: [
    { key: 'zScore', label: 'Z score', highlight: true, sublabel: 'z = (x − μ) / σ' },
    { key: 'xVal', label: 'Raw score x', sublabel: 'x = μ + z·σ' },
    { key: 'percentile', label: 'Percentile Φ(z)' },
    { key: 'above', label: 'P(Z > z)' },
    { key: 'twoTailed', label: 'Two-tailed p' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(ZScoreCalculatorL10n, locale, k, fb)
    const mu = toNumStrict(v.mu)
    const sigma = toNumStrict(v.sigma)
    const blank = { xVal: '—', percentile: '—', above: '—', twoTailed: '—' }
    if (isNaN(mu) || isNaN(sigma) || sigma <= 0) {
      return { zScore: `⚠️ ${L('errInput', 'Enter a valid mean and a std. deviation > 0')}`, ...blank }
    }
    let zVal: number, xOut: string
    if (v.mode === 'z2x') {
      const zIn = toNumStrict(v.z)
      if (isNaN(zIn)) {
        return { zScore: `⚠️ ${L('errZ', 'Enter a numeric z score')}`, ...blank }
      }
      zVal = zIn
      xOut = f(mu + zIn * sigma, 2)
    } else {
      const x = toNumStrict(v.x)
      if (isNaN(x)) {
        return { zScore: `⚠️ ${L('errX', 'Enter a numeric raw score')}`, ...blank }
      }
      zVal = (x - mu) / sigma
      xOut = f(x, 2)
    }
    const cdf = normCdf(zVal)
    return {
      zScore: f(zVal),
      xVal: xOut,
      percentile: fmtPct(cdf * 100, 2),
      above: fmtPct((1 - cdf) * 100, 2),
      twoTailed: fmtPct(2 * (1 - normCdf(Math.abs(zVal))) * 100, 2),
    }
  },
  chart: { kind: 'series', title: 'The standard normal curve (μ = 0, σ = 1)' },
  series: () => {
    const xs = Array.from({ length: 17 }, (_, i) => -4 + i * 0.5)
    return {
      xLabels: xs.map((x) => `${x}`),
      lines: [
        { key: 'pdf', label: 'φ(z) = e^(−z²/2)/√(2π)', color: 'var(--chart-coral)', points: xs.map((x) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI)), area: true },
      ],
      formatY: (x) => x.toFixed(3),
    }
  },
  presets: [
    { label: 'IQ 130 (μ=100, σ=15)', values: { mode: 'x2z', x: '130', mu: '100', sigma: '15' } },
    { label: 'Top 5% cutoff: z = 1.645', values: { mode: 'z2x', z: '1.645', mu: '100', sigma: '15' } },
    { label: 'Below average: 85 IQ', values: { mode: 'x2z', x: '85', mu: '100', sigma: '15' } },
  ],
  note: '🔔 z = (x − μ)/σ counts how many standard deviations a value sits from the mean. Probabilities use the Abramowitz-Stegun 26.2.17 rational approximation of the normal CDF (|error| < 7.5×10⁻⁸). Rule of thumb: 68% of values lie within ±1σ, 95% within ±1.96σ, 99.7% within ±3σ.',
})
