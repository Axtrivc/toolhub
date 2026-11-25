'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum, toNumStrict } from '@/lib/format'
import { cacLtvCalculatorL10n } from '@/lib/i18n/tools-l10n/cac-ltv-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'cac-ltv-calculator': cacLtvCalculatorL10n })

// ───────────────────────────────────────────
// CAC & LTV Calculator(获客成本与客户终身价值)
// ───────────────────────────────────────────
export const CacLtvCalculatorClient = makeCalculatorClient({
  slug: 'cac-ltv-calculator',
  l10n: cacLtvCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Healthy SaaS (3.2:1)', values: { marketingSpend: '50000', newCustomers: '200', arpu: '50', grossMargin: '80', churn: '5' } },
    { label: 'Churn problem', values: { marketingSpend: '50000', newCustomers: '200', arpu: '50', grossMargin: '80', churn: '12' } },
    { label: 'E-commerce mix', values: { marketingSpend: '20000', newCustomers: '500', arpu: '35', grossMargin: '55', churn: '9' } },
  ],
  inputs: [
    { key: 'marketingSpend', label: 'Total marketing spend', suffix: '$', default: '50000', slider: { min: 0, max: 500000, step: 1000 } },
    { key: 'newCustomers', label: 'New customers acquired', default: '200', slider: { min: 1, max: 5000, step: 10 } },
    { key: 'arpu', label: 'ARPU (revenue / user / month)', suffix: '$', default: '50', slider: { min: 0, max: 500, step: 5 } },
    { key: 'grossMargin', label: 'Gross margin', suffix: '%', default: '80', slider: { min: 0, max: 100, step: 1 } },
    { key: 'churn', label: 'Monthly churn', suffix: '%', default: '5', slider: { min: 0.5, max: 25, step: 0.5 } },
  ],
  outputs: [
    { key: 'ratio', label: 'LTV : CAC ratio', highlight: true },
    { key: 'verdict', label: 'Diagnosis' },
    { key: 'cac', label: 'CAC — customer acquisition cost' },
    { key: 'ltv', label: 'LTV — lifetime value', sublabel: 'Margin-adjusted' },
    { key: 'payback', label: 'CAC payback period' },
    { key: 'lifetime', label: 'Avg customer lifetime' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('cac-ltv-calculator', locale, key, fb)
    const spend = toNumStrict(v.marketingSpend)
    const cust = toNumStrict(v.newCustomers)
    const arpu = toNumStrict(v.arpu)
    const margin = toNumStrict(v.grossMargin)
    const churn = toNumStrict(v.churn)
    if ([spend, cust, arpu, margin, churn].some((n) => Number.isNaN(n)) || spend < 0 || !(cust > 0) || arpu < 0 || margin < 0 || margin > 100 || !(churn > 0)) {
      return {
        ratio: `⚠️ ${T('errInvalid', 'Spend ≥ 0, customers ≥ 1, margin 0–100%, churn > 0')}`,
        verdict: '—', cac: '—', ltv: '—', payback: '—', lifetime: '—',
      }
    }
    const cac = spend / cust
    // LTV = ARPU × 毛利率 ÷ 月流失率(平均生命周期 = 1/churn 个月)
    const lifetimeMonths = 100 / churn
    const ltv = (arpu * (margin / 100)) * lifetimeMonths
    const monthlyMargin = arpu * (margin / 100)
    const payback = monthlyMargin > 0 ? cac / monthlyMargin : Number.POSITIVE_INFINITY
    const ratio = cac > 0 ? ltv / cac : Number.POSITIVE_INFINITY
    // spend=0 → CAC=0 → 比率无穷大;fmtNum(Infinity) 会折叠成 '—' 占位,
    // 高亮结果会显示成 "— : 1" 且与 verdict 矛盾,这里显式展示 ∞
    const ratioStr = Number.isFinite(ratio) ? `${fmtNum(ratio, 1)} : 1` : '∞ : 1'
    let verdict: string
    if (ratio < 1) verdict = `🔴 ${T('vDanger', 'Losing money on every customer — fix retention or CAC before scaling')}`
    else if (ratio < 3) verdict = `🟡 ${T('vBelow', 'Below the 3:1 golden rule — improve retention or lower acquisition cost')}`
    else if (ratio <= 5) verdict = `🟢 ${T('vGolden', 'Healthy unit economics — inside the 3:1–5:1 golden zone')}`
    else verdict = `🔵 ${T('vHigh', 'Very efficient — you may be underinvesting in growth')}`
    return {
      ratio: ratioStr,
      verdict,
      cac: fmtUSD(cac, 2),
      ltv: fmtUSD(ltv, 2),
      payback: Number.isFinite(payback) ? `${fmtNum(payback, 1)} ${T('monthsWord', 'months')}` : '—',
      lifetime: `${fmtNum(lifetimeMonths, 1)} ${T('monthsWord', 'months')}`,
    }
  },
  chart: {
    kind: 'gauge',
    title: 'LTV:CAC health gauge',
    valueKey: 'ratio',
    min: 0,
    max: (vals) => {
      const spend = toNum(vals.marketingSpend)
      const cust = toNum(vals.newCustomers)
      const arpu = toNum(vals.arpu)
      const margin = toNum(vals.grossMargin)
      const churn = toNum(vals.churn)
      const cac = cust > 0 ? spend / cust : 0
      const ltv = churn > 0 ? (arpu * (margin / 100)) / (churn / 100) : 0
      const ratio = cac > 0 ? ltv / cac : 0
      return Math.min(12, Math.max(6, ratio * 1.4))
    },
    zones: [
      { upTo: 1, color: 'var(--chart-ink)', label: 'Danger' },
      { upTo: 3, color: 'var(--chart-amber)', label: 'Below target' },
      { upTo: 5, color: 'var(--chart-teal)', label: 'Golden zone' },
      { upTo: 99, color: 'var(--chart-coral)', label: 'Underinvesting' },
    ],
    formatValue: (n) => `${n.toFixed(1)} : 1`,
    caption: '3:1 = golden rule',
  },
  note: '💡 Benchmarks: LTV:CAC below 1:1 means you lose money on every customer; ~3:1 is the SaaS golden rule; above 5:1 often means you can afford to spend more on growth. CAC payback under 12 months keeps cash-flow healthy.',
})
