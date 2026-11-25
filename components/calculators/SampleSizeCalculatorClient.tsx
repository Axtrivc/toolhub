'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { SampleSizeCalculatorL10n } from '@/lib/i18n/tools-l10n/sample-size-calculator'
import { f, Z_BY_LEVEL } from './batch31Calculators.shared'

// ── 样本量计算器 ──
export const SampleSizeCalculatorClient = makeCalculatorClient({
  slug: 'sample-size-calculator',
  l10n: SampleSizeCalculatorL10n,
  sample: { N: '100000', level: '95', moe: '5', p: '50' },
  urlState: true,
  inputs: [
    // "0 = 无限总体"提示放标签括号里(老工具惯例,如 "Property tax (per year)"):
    // suffix 渲染在输入框内右侧(pr-16 ≈ 64px),"0 = infinite" 约 90px 会压到数字;
    // 且 CSV/摘要把 suffix 拼在值后,读出来是 "Population size: 20000 = infinite" 歧义
    { key: 'N', label: 'Population size (0 = infinite)', default: '0', slider: { min: 0, max: 1000000, step: 1000 } },
    { key: 'level', label: 'Confidence level', default: '95', options: [
      // 短标签:同 confidence-interval,375px 下三等分胶囊放不下带 z 值的长文案
      { label: '90%', value: '90' },
      { label: '95%', value: '95' },
      { label: '99%', value: '99' },
    ]},
    { key: 'moe', label: 'Margin of error', suffix: '%', default: '5', slider: { min: 0.5, max: 20, step: 0.5 } },
    { key: 'p', label: 'Expected proportion', suffix: '%', default: '50', slider: { min: 1, max: 99, step: 1 } },
  ],
  outputs: [
    { key: 'required', label: 'Required sample size', highlight: true },
    { key: 'infinite', label: 'Without population correction' },
    { key: 'saved', label: 'Saved by the correction' },
    { key: 'z', label: 'Critical value z' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(SampleSizeCalculatorL10n, locale, k, fb)
    const N = toNum(v.N)
    const moe = toNum(v.moe)
    // toNumStrict + 严格 (0,100) 开区间:清空/0/100 都拦 —— Cochran 在零方差下
    // 退化成 n₀ = 0,把『所需样本量: 0』当可用答案展示是误导
    const p = toNumStrict(v.p)
    const z = Z_BY_LEVEL[v.level] ?? 1.96
    const blank = { infinite: '—', saved: '—', z: f(z, 3) }
    if (!(moe > 0) || moe >= 100 || isNaN(p) || p <= 0 || p >= 100 || N < 0) {
      return { required: `⚠️ ${L('errInput', 'Margin must be 0-100%, expected proportion strictly between 0 and 100%, population ≥ 0')}`, ...blank }
    }
    const q = p / 100
    const e = moe / 100
    const n0 = (z * z * q * (1 - q)) / (e * e)
    const nInf = Math.ceil(n0)
    if (N > 0) {
      const nAdj = Math.ceil(n0 / (1 + n0 / N))
      return {
        required: `${nAdj.toLocaleString('en-US')}`,
        infinite: `${nInf.toLocaleString('en-US')}`,
        saved: `${(nInf - nAdj).toLocaleString('en-US')}`,
        z: f(z, 3),
      }
    }
    return {
      required: `${nInf.toLocaleString('en-US')}`,
      infinite: `${nInf.toLocaleString('en-US')}`,
      saved: L('none', '— (infinite population)'),
      z: f(z, 3),
    }
  },
  // 标题不带固定参数:曲线跟随当前的置信水平与 p,写死 "(95%, p = 50%)" 会在
  // 用户改参数后与图对不上(series 与标题不同源)
  chart: { kind: 'series', title: 'Required sample size vs margin of error' },
  series: (v) => {
    const z = Z_BY_LEVEL[v.level] ?? 1.96
    const q = toNum(v.p) / 100
    if (!(q > 0 && q < 1)) return null
    const moes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    return {
      xLabels: moes.map((m) => `±${m}%`),
      lines: [
        { key: 'n', label: 'Required n (infinite population)', color: 'var(--chart-coral)', points: moes.map((m) => Math.ceil((z * z * q * (1 - q)) / (m / 100) ** 2)), area: true },
      ],
      formatY: (x) => Math.round(x).toLocaleString('en-US'),
    }
  },
  presets: [
    { label: 'National poll: 95%, ±3%', values: { N: '0', level: '95', moe: '3', p: '50' } },
    { label: 'Customer survey: 95%, ±5%', values: { N: '0', level: '95', moe: '5', p: '50' } },
    { label: 'Association of 200: 95%, ±5%', values: { N: '200', level: '95', moe: '5', p: '50' } },
  ],
  note: '🎯 p = 50% is the safe default — it maximizes p(1−p), so the sample covers any outcome. The finite-population correction n = n₀/(1 + n₀/N) only matters below roughly N = 20,000; halving the margin quadruples the sample, which is why ±1% polls need ~9,600 respondents.',
})
