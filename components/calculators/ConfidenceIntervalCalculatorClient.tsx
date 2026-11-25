'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtPct, toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { ConfidenceIntervalCalculatorL10n } from '@/lib/i18n/tools-l10n/confidence-interval-calculator'
import { f, Z_BY_LEVEL } from './batch31Calculators.shared'

export const ConfidenceIntervalCalculatorClient = makeCalculatorClient({
  slug: 'confidence-interval-calculator',
  l10n: ConfidenceIntervalCalculatorL10n,
  sample: { mode: 'mean', mean: '4.2', sd: '1.1', n: '150', level: '95' },
  urlState: true,
  inputs: [
    { key: 'mode', label: 'Data type', default: 'mean', options: [
      { label: 'Mean (x̄, s, n)', value: 'mean' },
      { label: 'Proportion (p, n)', value: 'prop' },
    ]},
    { key: 'mean', label: 'Sample mean', default: '4.2', slider: { min: 0, max: 100, step: 1 } },
    { key: 'sd', label: 'Sample std. deviation', suffix: 's', default: '1.1', slider: { min: 0, max: 50, step: 0.1 } },
    { key: 'p', label: 'Sample proportion', suffix: '%', default: '55', slider: { min: 1, max: 99, step: 1 } },
    { key: 'n', label: 'Sample size', default: '150', slider: { min: 5, max: 2000, step: 5 } },
    { key: 'level', label: 'Confidence level', default: '95', options: [
      // 短标签:375px 下三等分胶囊放不下 "90% (z = 1.645)"(会被 truncate 成省略号),
      // z 值由输出区 Critical value z 行完整给出
      { label: '90%', value: '90' },
      { label: '95%', value: '95' },
      { label: '99%', value: '99' },
    ]},
  ],
  outputs: [
    { key: 'ci', label: 'Confidence interval', highlight: true },
    { key: 'moe', label: 'Margin of error' },
    { key: 'se', label: 'Standard error' },
    { key: 'z', label: 'Critical value z' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(ConfidenceIntervalCalculatorL10n, locale, k, fb)
    const n = toNumStrict(v.n)
    const z = Z_BY_LEVEL[v.level] ?? 1.96
    const blank = { moe: '—', se: '—', z: f(z, 3) }
    if (isNaN(n) || n < 2) {
      return { ci: `⚠️ ${L('errN', 'Sample size must be at least 2')}`, ...blank }
    }
    if (v.mode === 'prop') {
      // toNumStrict:清空输入显式 ⚠️(toNum 会把空串折叠成 0,静默输出 "0% – 0%")
      const p = toNumStrict(v.p)
      if (isNaN(p) || p < 0 || p > 100) {
        return { ci: `⚠️ ${L('errProp', 'Proportion must be between 0 and 100%')}`, ...blank }
      }
      const q = p / 100
      const se = Math.sqrt((q * (1 - q)) / n)
      const moe = z * se
      return {
        ci: `${fmtPct((q - moe) * 100, 1)} – ${fmtPct((q + moe) * 100, 1)}`,
        moe: `±${fmtPct(moe * 100, 1)}`,
        se: fmtPct(se * 100, 2),
        z: f(z, 3),
      }
    }
    const mean = toNumStrict(v.mean)
    // toNumStrict:清空 sd 显式 ⚠️(否则空串折叠成 0,静默输出零宽区间,与 n/mean 口径不一)
    const sd = toNumStrict(v.sd)
    if (isNaN(mean) || isNaN(sd) || sd < 0) {
      return { ci: `⚠️ ${L('errNumeric', 'Enter a valid mean and non-negative std. deviation')}`, ...blank }
    }
    const se = sd / Math.sqrt(n)
    const moe = z * se
    return {
      ci: `${f(mean - moe, 3)} – ${f(mean + moe, 3)}`,
      moe: `±${f(moe, 3)}`,
      se: f(se, 4),
      z: f(z, 3),
    }
  },
  chart: { kind: 'series', title: 'Margin of error shrinks with √n' },
  series: (v) => {
    const z = Z_BY_LEVEL[v.level] ?? 1.96
    const marks = [10, 25, 50, 100, 250, 500, 1000]
    let se: (n: number) => number
    if (v.mode === 'prop') {
      const q = toNum(v.p) / 100
      if (!(q > 0 && q < 1)) return null
      se = (m) => Math.sqrt((q * (1 - q)) / m)
    } else {
      const sd = toNum(v.sd)
      if (!(sd >= 0)) return null
      se = (m) => sd / Math.sqrt(m)
    }
    return {
      xLabels: marks.map((m) => `${m}`),
      lines: [
        { key: 'moe', label: 'Margin of error', color: 'var(--chart-coral)', points: marks.map((m) => z * se(m)), area: true },
      ],
      formatY: (x) => `±${x.toFixed(3)}`,
    }
  },
  presets: [
    { label: 'Delivery time: 4.2 ± ?, 95%', values: { mode: 'mean', mean: '4.2', sd: '1.1', n: '150', level: '95' } },
    { label: 'Poll: 55%, n = 1000, 95%', values: { mode: 'prop', p: '55', n: '1000', level: '95' } },
    { label: 'Clinical trial: 8.4 days, n = 64, 99%', values: { mode: 'mean', mean: '8.4', sd: '2.6', n: '64', level: '99' } },
  ],
  note: '📊 Mean mode uses CI = x̄ ± z·s/√n (σ unknown, n ≥ 30 for the normal approximation to hold); proportion mode is the Wald interval p̂ ± z·√(p̂(1−p̂)/n). For small samples or proportions near 0/1 use a t-interval or the Wilson score interval instead — Wald undercovers there.',
})
