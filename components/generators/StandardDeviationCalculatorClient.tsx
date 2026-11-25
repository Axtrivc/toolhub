'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum } from '@/lib/format'
import { standardDeviationCalculatorL10n } from '@/lib/i18n/tools-l10n/standard-deviation-calculator'
import { parseDataset } from './batchGenerators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'standard-deviation-calculator': standardDeviationCalculatorL10n })

// ── 标准差计算器 ──
export const StandardDeviationCalculatorClient = makeCalculatorClient({
  slug: 'standard-deviation-calculator',
  l10n: standardDeviationCalculatorL10n,
  // type:'text' 必须显式声明:缺省渲染 <input type="number">,逗号串会被浏览器
  // 消毒成空——输入框看着空白、结果却照算,"没算 vs 算了"无从分辨(B2/F3)
  inputs: [{ key: 'numbers', label: 'Numbers (comma-separated)', default: '4, 8, 15, 16, 23, 42', type: 'text' }],
  outputs: [
    { key: 'mean', label: 'Mean' },
    { key: 'stddev', label: 'Standard deviation (population)', highlight: true },
    { key: 'sampleStddev', label: 'Standard deviation (sample, n−1)' },
    { key: 'variance', label: 'Variance (population)' },
    { key: 'count', label: 'Count' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('standard-deviation-calculator', locale, key, fb)
    const { nums, notice } = parseDataset(v.numbers, T)
    if (nums.length === 0) return { mean: '—', stddev: '—', sampleStddev: '—', variance: '—', count: '0' }
    const n = nums.length
    const mean = nums.reduce((a, b) => a + b, 0) / n
    const ss = nums.reduce((a, b) => a + (b - mean) ** 2, 0) // 离差平方和
    const variance = ss / n // 总体方差(÷N)
    const stddev = Math.sqrt(variance)
    // 样本口径(÷(n−1),贝塞尔校正):n≥2 才有意义,单值无样本方差
    const sampleVar = n >= 2 ? ss / (n - 1) : null
    return {
      mean: fmtNum(mean, 4),
      stddev: fmtNum(stddev, 4),
      sampleStddev: sampleVar === null ? '—' : fmtNum(Math.sqrt(sampleVar), 4),
      variance: fmtNum(variance, 4),
      // 截断提示挂在 Count 卡:主数字卡保持干净,又解释了为什么 count 有上限
      count: String(n) + notice,
    }
  },
  chart: { kind: 'series', title: 'Your numbers vs mean' },
  series: (v) => {
    const { nums } = parseDataset(v.numbers)
    if (nums.length < 2) return null
    const mean = nums.reduce((a, b) => a + b, 0) / nums.length
    const step = Math.max(1, Math.ceil(nums.length / 12))
    return {
      xLabels: nums.map((_, i) => (i % step === 0 || i === nums.length - 1 ? `#${i + 1}` : '')),
      lines: [
        { key: 'value', label: 'Value', color: 'var(--chart-coral)', points: nums },
        { key: 'mean', label: 'Mean', color: 'var(--chart-amber)', points: nums.map(() => mean), dashed: true },
      ],
    }
  },
  note: "📊 Population stddev divides by N; sample stddev (Bessel's correction) divides by N−1. Both are shown above.",
})
