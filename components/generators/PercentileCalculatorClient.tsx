'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { percentileCalculatorL10n } from '@/lib/i18n/tools-l10n/percentile-calculator'
import { parseDataset } from './batchGenerators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { toNumStrict } from '@/lib/format'

const tui = makeRegistryTui({ 'percentile-calculator': percentileCalculatorL10n })

// ── 百分位数计算器 ──
export const PercentileCalculatorClient = makeCalculatorClient({
  slug: 'percentile-calculator',
  l10n: percentileCalculatorL10n,
  inputs: [
    // 同标准差:type:'text' 防 type="number" 把逗号列表消毒成空显示
    { key: 'numbers', label: 'Numbers (comma-separated)', default: '15, 20, 35, 40, 50', type: 'text' },
    { key: 'p', label: 'Percentile', suffix: '%', default: '90', slider: { min: 0, max: 100, step: 1 } },
  ],
  outputs: [{ key: 'result', label: 'Percentile value', highlight: true }],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('percentile-calculator', locale, key, fb)
    const { nums: unsorted, notice } = parseDataset(v.numbers, T)
    if (unsorted.length === 0) return { result: '—' }
    // 线性插值按位次取数,必须升序(与原实现一致)
    const nums = unsorted.slice().sort((a, b) => a - b)
    const pRaw = String(v.p ?? '').trim() === '' ? NaN : toNumStrict(v.p)
    if (!Number.isFinite(pRaw) || pRaw < 0 || pRaw > 100) {
      return { result: `⚠️ ${T('errRange', 'Percentile must be a number between 0 and 100 (got: ' + String(v.p) + ')')}` }
    }
    const p = pRaw
    // 线性插值法
    const rank = (p / 100) * (nums.length - 1)
    const lo = Math.floor(rank)
    const hi = Math.ceil(rank)
    const result = lo === hi ? nums[lo] : nums[lo] + (rank - lo) * (nums[hi] - nums[lo])
    // 唯一输出即主卡,截断提示随结果内联(lcm-gcd 同款警告后缀惯例)
    return { result: fmtNum(result, 4) + notice }
  },
  chart: { kind: 'series', title: 'Distribution' },
  series: (v) => {
    const { nums: unsorted } = parseDataset(v.numbers)
    if (unsorted.length < 2) return null
    const nums = unsorted.slice().sort((a, b) => a - b)
    const p = String(v.p ?? '').trim() === '' ? NaN : toNumStrict(v.p)
    if (!Number.isFinite(p) || p < 0 || p > 100) return null
    const rank = (p / 100) * (nums.length - 1)
    const lo = Math.floor(rank), hi = Math.ceil(rank)
    const result = lo === hi ? nums[lo] : nums[lo] + (rank - lo) * (nums[hi] - nums[lo])
    return {
      xLabels: nums.map((_, i) => `#${i + 1}`),
      lines: [
        { key: 'sorted', label: 'Sorted values', color: 'var(--chart-coral)', points: nums },
        { key: 'pct', label: `P${Math.round(p)}`, color: 'var(--chart-teal)', points: nums.map(() => result), dashed: true },
      ],
    }
  },
  note: "📈 90th percentile means 90% of values are below this number. Uses linear interpolation (inclusive method, like Excel's PERCENTILE.INC). Common in test scores and performance metrics.",
})
