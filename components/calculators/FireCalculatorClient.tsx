'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, fmtPct, toNumStrict } from '@/lib/format'
import { fireCalculatorL10n } from '@/lib/i18n/tools-l10n/fire-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'fire-calculator': fireCalculatorL10n })

// ───────────────────────────────────────────
// FIRE Calculator(财务自由提前退休)
// ───────────────────────────────────────────

/**
 * 求解组合价值首次达到目标所需的年数(逐年在 [0,80] 内扫描,
 * 命中区间内线性插值精确到月;80 年仍未达标返回 null)。
 * balance(t) = P(1+r)^t + S×((1+r)^t − 1)/r,r=0 退化为线性。
 */
function fireYearsTo(target: number, principal: number, annual: number, r: number): number | null {
  const bal = (t: number) => {
    if (r <= 0) return principal + annual * t
    const g = Math.pow(1 + r, t)
    return principal * g + annual * ((g - 1) / r)
  }
  if (bal(0) >= target) return 0
  for (let t = 1; t <= 80; t++) {
    const cur = bal(t)
    if (cur >= target) {
      const prev = bal(t - 1)
      return cur > prev ? t - 1 + (target - prev) / (cur - prev) : t - 1
    }
  }
  return null
}

export const FireCalculatorClient = makeCalculatorClient({
  slug: 'fire-calculator',
  l10n: fireCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Lean FIRE ($28k/yr)', values: { annualSpending: '28000', annualSavings: '45000' } },
    { label: 'Regular FIRE ($50k/yr)', values: { annualSpending: '50000', annualSavings: '50000' } },
    { label: 'Aggressive 60% rate', values: { annualSpending: '40000', annualSavings: '60000' } },
  ],
  inputs: [
    { key: 'annualSpending', label: 'Annual spending in retirement', suffix: '$', default: '40000', slider: { min: 10000, max: 200000, step: 1000 } },
    { key: 'currentSavings', label: 'Current savings (net worth)', suffix: '$', default: '100000', slider: { min: 0, max: 1000000, step: 5000 } },
    { key: 'annualSavings', label: 'Annual savings', suffix: '$', default: '30000', slider: { min: 0, max: 200000, step: 1000 } },
    { key: 'realReturn', label: 'Real return (after inflation)', suffix: '%', default: '5', slider: { min: 0, max: 12, step: 0.5 } },
    { key: 'swr', label: 'Safe withdrawal rate (SWR)', suffix: '%', default: '4', slider: { min: 2, max: 10, step: 0.25 } },
  ],
  outputs: [
    { key: 'fireNumber', label: 'Your FIRE number', highlight: true, sublabel: 'Annual spending ÷ SWR' },
    { key: 'years', label: 'Years to financial independence' },
    { key: 'retireYear', label: 'Target retirement year' },
    { key: 'savingsRate', label: 'Current savings rate', sublabel: 'Savings ÷ (savings + spending)' },
    { key: 'boost10', label: '+10% savings rate pulls FI closer by' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('fire-calculator', locale, key, fb)
    const spend = toNumStrict(v.annualSpending)
    const principal = toNumStrict(v.currentSavings)
    const annual = toNumStrict(v.annualSavings)
    const r = toNumStrict(v.realReturn)
    const swr = toNumStrict(v.swr)
    if ([spend, principal, annual, r, swr].some((n) => Number.isNaN(n)) || !(spend > 0) || !(swr > 0) || principal < 0 || annual < 0 || r < 0) {
      return {
        fireNumber: `⚠️ ${T('errInvalid', 'Enter positive spending and a withdrawal rate above 0%')}`,
        years: '—', retireYear: '—', savingsRate: '—', boost10: '—',
      }
    }
    const target = spend / (swr / 100)
    const years = fireYearsTo(target, principal, annual, r / 100)
    const income = annual + spend
    const rate = income > 0 ? annual / income : 0
    // 储蓄率压缩效应:储蓄率 +10pp(年储蓄 = S + 0.1×(S+spend))后重解年数
    let boost = '—'
    if (years != null) {
      const years2 = fireYearsTo(target, principal, annual + 0.1 * income, r / 100)
      if (years2 != null) boost = `${fmtNum(Math.max(0, years - years2), 1)} ${T('yearsWord', 'years')}`
    }
    return {
      fireNumber: fmtUSD(target, 0),
      years:
        years == null
          ? `⚠️ ${T('errUnreachable', 'Not reachable within 80 years — save more or spend less')}`
          : `${fmtNum(years, 1)} ${T('yearsWord', 'years')}`,
      retireYear: '—',
      savingsRate: fmtPct(rate * 100, 1),
      boost10: boost,
    }
  },
  // 目标退休年份依赖当前年份:挂载后计算,SSR/首帧保持 '—'
  deriveNow: (v): Record<string, string> => {
    const spend = toNumStrict(v.annualSpending)
    const principal = toNumStrict(v.currentSavings)
    const annual = toNumStrict(v.annualSavings)
    const r = toNumStrict(v.realReturn)
    const swr = toNumStrict(v.swr)
    if ([spend, principal, annual, r, swr].some((n) => Number.isNaN(n)) || !(spend > 0) || !(swr > 0)) return {}
    const years = fireYearsTo(spend / (swr / 100), principal, annual, r / 100)
    if (years == null) return {}
    return { retireYear: String(new Date().getFullYear() + Math.ceil(years)) }
  },
  chart: { kind: 'series', title: 'Portfolio Growth vs FIRE Target' },
  // 组合增长曲线(面积)+ FIRE 目标水平线(虚线),相交即财务自由
  series: (v) => {
    const spend = toNumStrict(v.annualSpending)
    const principal = toNumStrict(v.currentSavings)
    const annual = toNumStrict(v.annualSavings)
    const r = toNumStrict(v.realReturn)
    const swr = toNumStrict(v.swr)
    if ([spend, principal, annual, r, swr].some((n) => Number.isNaN(n)) || !(spend > 0) || !(swr > 0) || principal < 0 || annual < 0 || r < 0) return null
    const target = spend / (swr / 100)
    const years = fireYearsTo(target, principal, annual, r / 100)
    const horizon = Math.min(60, Math.ceil(years ?? 45) + 5)
    const rate = r / 100
    const bal = (t: number) => {
      if (rate <= 0) return principal + annual * t
      const g = Math.pow(1 + rate, t)
      return principal * g + annual * ((g - 1) / rate)
    }
    const xLabels: string[] = []
    const balance: number[] = []
    const fireLine: number[] = []
    for (let t = 0; t <= horizon; t++) {
      xLabels.push(t === 0 ? 'Now' : `Yr ${t}`)
      balance.push(bal(t))
      fireLine.push(target)
    }
    return {
      xLabels,
      lines: [
        { key: 'portfolio', label: 'Portfolio value', color: 'var(--chart-teal)', points: balance, area: true },
        { key: 'target', label: 'FIRE target', color: 'var(--chart-amber)', points: fireLine, dashed: true },
      ],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
  note: '💡 The classic 4% rule implies a FIRE number of 25× annual spending. Returns here are real (after inflation), so all figures are in today\'s dollars — no inflation adjustment needed.',
})
