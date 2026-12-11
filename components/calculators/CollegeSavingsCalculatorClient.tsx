'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { CollegeSavingsCalculatorL10n } from '@/lib/i18n/tools-l10n/college-savings-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'college-savings-calculator': CollegeSavingsCalculatorL10n })

// ── 大学储蓄计算器 ──
export const CollegeSavingsCalculatorClient = makeCalculatorClient({
  slug: 'college-savings-calculator',
  l10n: CollegeSavingsCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'childAge', label: "Child's age", default: '8', slider: { min: 0, max: 17, step: 1 } },
    { key: 'annualCost', label: 'Annual cost today', suffix: '$', default: '32000', slider: { min: 5000, max: 90000, step: 500 } },
    { key: 'years', label: 'Years of college', default: '4', slider: { min: 1, max: 6, step: 1 } },
    { key: 'inflation', label: 'Cost inflation', suffix: '%/yr', default: '5', slider: { min: 0, max: 10, step: 0.5 } },
    { key: 'currentSavings', label: 'Current savings', suffix: '$', default: '10000', slider: { min: 0, max: 200000, step: 500 } },
    { key: 'returnRate', label: 'Expected return', suffix: '%/yr', default: '6', slider: { min: 0, max: 10, step: 0.5 } },
  ],
  presets: [
    { label: 'Public in-state', values: { annualCost: '32000' } },
    { label: 'Public out-of-state', values: { annualCost: '52500' } },
    { label: 'Private university', values: { annualCost: '67500' } },
  ],
  outputs: [
    { key: 'monthlyNeed', label: 'Save per month', highlight: true, sublabel: 'On top of current savings' },
    // (line.target 画的是全部学年合计,标签已与 totalCost 卡片对齐,见 series 配置)
    { key: 'costAtStart', label: 'First-year cost at enrollment' },
    { key: 'totalCost', label: 'Total cost of college' },
    { key: 'savingsFV', label: 'Savings by enrollment' },
  ],
  compute: (v, locale) => {
    const age = toNum(v.childAge)
    const cost = toNumStrict(v.annualCost)
    const years = Math.round(toNum(v.years))
    const infl = toNum(v.inflation) / 100
    const saved = toNum(v.currentSavings)
    const ret = toNum(v.returnRate) / 100
    if (isNaN(cost) || cost <= 0 || age < 0 || age > 17 || years < 1 || years > 6 || infl < 0 || ret < 0 || saved < 0) {
      return {
        monthlyNeed: `⚠️ ${tui('college-savings-calculator', locale, 'errInvalid', 'Enter a valid age (0-17), positive annual cost, and reasonable rates')}`,
        costAtStart: '—', totalCost: '—', savingsFV: '—',
      }
    }
    const n = 18 - age // years until enrollment
    // 每个学年 k 的费用 = 今天年费 × (1+infl)^(n+k):四年制是四笔逐年递增的数字
    let total = 0
    for (let k = 0; k < years; k++) total += cost * Math.pow(1 + infl, n + k)
    const firstYear = cost * Math.pow(1 + infl, n)
    const mr = ret / 12
    const fvSaved = saved * Math.pow(1 + mr, 12 * n)
    const need = Math.max(0, total - fvSaved)
    let monthly: number
    if (n === 0) monthly = need
    else if (mr === 0) monthly = need / (12 * n)
    else monthly = need / ((Math.pow(1 + mr, 12 * n) - 1) / mr)
    return {
      monthlyNeed: fmtUSD(monthly),
      costAtStart: fmtUSD(firstYear, 0),
      totalCost: fmtUSD(total, 0),
      savingsFV: fmtUSD(fvSaved, 0),
    }
  },
  chart: { kind: 'series', title: 'Savings growth vs total cost' },
  series: (v) => {
    const age = toNum(v.childAge)
    const cost = toNum(v.annualCost)
    const years = Math.round(toNum(v.years))
    const infl = toNum(v.inflation) / 100
    const saved = toNum(v.currentSavings)
    const ret = toNum(v.returnRate) / 100
    if (!(cost > 0) || age < 0 || age > 17 || years < 1 || years > 6 || infl < 0 || ret < 0 || saved < 0) return null
    const n = 18 - age
    let total = 0
    for (let k = 0; k < years; k++) total += cost * Math.pow(1 + infl, n + k)
    const mr = ret / 12
    const fvSaved = saved * Math.pow(1 + mr, 12 * n)
    const need = Math.max(0, total - fvSaved)
    const monthly = n === 0 ? need : mr === 0 ? need / (12 * n) : need / ((Math.pow(1 + mr, 12 * n) - 1) / mr)
    // 采样步长随年限放大:共享 LineAreaChart 窄屏只取 ~4 个刻度并强制补末端
    // 刻度,逐年采样时末端两刻度(Y9/Y10)相邻互压成 "Y910"。隔 2 年采样
    // (距入学 ≥13 年时隔 3 年)让末端刻度与前一刻度至少隔 2 个采样点,
    // 各 childAge(0-17)下移动端刻度均不叠字,曲线形状不变(等间隔采样)。
    const step = n >= 13 ? 3 : 2
    const marks: number[] = []
    for (let y = 0; y < n; y += step) marks.push(y)
    if (marks[marks.length - 1] !== n) marks.push(n)
    const balanceAt = (y: number) => saved * Math.pow(1 + mr, 12 * y) + (mr === 0 ? monthly * 12 * y : monthly * ((Math.pow(1 + mr, 12 * y) - 1) / mr))
    return {
      xLabels: marks.map((y) => (y === 0 ? 'Now' : `Y${y}`)),
      lines: [
        { key: 'balance', label: 'Projected account balance', color: 'var(--chart-coral)', points: marks.map(balanceAt), area: true },
        { key: 'target', label: 'Total cost of college', color: 'var(--chart-ink)', points: marks.map(() => total), dashed: true },
      ],
      formatY: (n2) => fmtUSD(n2, 0),
    }
  },
  note: '🎓 Presets use College Board 2026-27 average on-campus budgets (tuition + housing + extras; Trends in College Pricing 2026, checked 2026-12): in-state public ≈ $32k, out-of-state ≈ $52.5k, private nonprofit ≈ $67.5k. A 529 grows tax-free for education — but only after you know the target.',
})
