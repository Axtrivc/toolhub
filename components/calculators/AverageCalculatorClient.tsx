'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum } from '@/lib/format'
import { averageCalculatorL10n } from '@/lib/i18n/tools-l10n/average-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'average-calculator': averageCalculatorL10n })

// ════════════════════════════════════════════
// 1 个配置驱动计算器:Average
// ════════════════════════════════════════════

export const AverageCalculatorClient = makeCalculatorClient({
  slug: 'average-calculator',
  l10n: averageCalculatorL10n,
  // B3 URL 分享:数字列表无敏感信息,?numbers=12,15,18 可直接分享结果链接
  urlState: true,
  inputs: [
    {
      key: 'numbers',
      label: 'Numbers (separate with commas, spaces, or new lines)',
      default: '12, 15, 18, 22, 9, 14',
      placeholder: '12, 15, 18, 22',
      type: 'text',
    },
  ],
  outputs: [
    { key: 'count', label: 'Count' },
    { key: 'sum', label: 'Sum' },
    { key: 'mean', label: 'Average (mean)', highlight: true },
    { key: 'median', label: 'Median' },
    { key: 'mode', label: 'Mode' },
    { key: 'min', label: 'Minimum' },
    { key: 'max', label: 'Maximum' },
    { key: 'range', label: 'Range' },
    { key: 'stdSample', label: 'Std deviation (sample)', sublabel: 'n − 1 denominator' },
    { key: 'stdPop', label: 'Std deviation (population)', sublabel: 'n denominator' },
    { key: 'ignored', label: 'Non-numeric entries' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('average-calculator', locale, key, fb)
    const tokens = (v.numbers || '')
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    const nums = tokens
      .map(Number)
      .filter((n) => isFinite(n))
      // 负零归一化:"-0" token 不再让 Minimum/Median 等显示成 "-0",
      // 也让 -0 与 0 在众数统计(Map key)里合并为同一个值
      .map((n) => (n === 0 ? 0 : n))
    // 非数字 token 不再静默丢弃:显式提示忽略了几个,避免 "12, abc, 15" 被当作只有 2 个数
    const ignoredCount = tokens.length - nums.length
    const ignored =
      ignoredCount > 0
        ? `⚠️ ${T('ignoredN', 'Ignored {n} non-numeric values').replace('{n}', String(ignoredCount))}`
        : '0'

    if (nums.length === 0) {
      return {
        count: '0', sum: '—', mean: '—', median: '—', mode: '—',
        min: '—', max: '—', range: '—', stdSample: '—', stdPop: '—',
        ignored,
      }
    }

    const count = nums.length
    const sum = nums.reduce((a, b) => a + b, 0)
    const mean = sum / count
    const sorted = [...nums].sort((a, b) => a - b)
    const median =
      count % 2 === 0
        ? (sorted[count / 2 - 1] + sorted[count / 2]) / 2
        : sorted[Math.floor(count / 2)]
    const min = sorted[0]
    const max = sorted[count - 1]
    const range = max - min

    // 众数:出现最频繁的值;并列时列出最小的前 3 个(更多则加省略号);全都不重复则无众数
    const freq = new Map<number, number>()
    for (const n of nums) freq.set(n, (freq.get(n) ?? 0) + 1)
    let maxFreq = 0
    for (const c of freq.values()) maxFreq = Math.max(maxFreq, c)
    let mode: string
    if (maxFreq <= 1) {
      mode = T('noMode', 'None (all values unique)')
    } else {
      const modes = Array.from(freq.entries())
        .filter(([, c]) => c === maxFreq)
        .map(([x]) => x)
        .sort((a, b) => a - b)
      mode =
        modes.slice(0, 3).map((x) => fmtNum(x)).join(', ') +
        (modes.length > 3 ? ', …' : '')
    }

    // 标准差两种口径:样本(n−1,无偏)与总体(n);单值时样本口径无定义
    const sqDiff = nums.reduce((a, x) => a + (x - mean) ** 2, 0)
    const stdSample = count > 1 ? Math.sqrt(sqDiff / (count - 1)) : NaN
    const stdPop = Math.sqrt(sqDiff / count)

    return {
      count: String(count),
      sum: fmtNum(sum),
      mean: fmtNum(mean),
      median: fmtNum(median),
      mode,
      min: fmtNum(min),
      max: fmtNum(max),
      range: fmtNum(range),
      stdSample: isFinite(stdSample) ? fmtNum(stdSample, 4) : '—',
      stdPop: fmtNum(stdPop, 4),
      ignored,
    }
  },
  chart: { kind: 'series', title: 'Your numbers' },
  series: (v) => {
    const nums = (v.numbers || '').split(/[\s,]+/).map((t) => t.trim()).filter(Boolean)
      .map(Number).filter((n) => isFinite(n))
    if (nums.length < 2) return null
    const mean = nums.reduce((a, b) => a + b, 0) / nums.length
    const step = Math.max(1, Math.ceil(nums.length / 12))
    const xLabels = nums.map((_, i) => (i % step === 0 || i === nums.length - 1 ? `#${i + 1}` : ''))
    return {
      xLabels,
      lines: [
        { key: 'value', label: 'Value', color: 'var(--chart-coral)', points: nums },
        { key: 'mean', label: 'Mean', color: 'var(--chart-amber)', points: nums.map(() => mean), dashed: true },
      ],
    }
  },
  note: '📊 Enter any list of numbers. Supports commas, spaces, or line breaks as separators.',
})
