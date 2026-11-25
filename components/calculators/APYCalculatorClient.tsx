'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNumStrict } from '@/lib/format'
import { apyCalculatorL10n } from '@/lib/i18n/tools-l10n/apy-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'apy-calculator': apyCalculatorL10n })

/** 第八批:金融 6 + 生活 4 + 几何 3 = 13 个计算器 */

// ── 金融类 ──

export const APYCalculatorClient = makeCalculatorClient({
  slug: 'apy-calculator',
  l10n: apyCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'principal', label: 'Principal', suffix: '$', default: '10000' },
    { key: 'apr', label: 'Annual rate (APR)', suffix: '%', default: '5', slider: { min: 0, max: 15, step: 0.05 } },
    { key: 'compound', label: 'Compounding', default: '12', options: [
      { label: 'Annually', value: '1' }, { label: 'Quarterly', value: '4' },
      { label: 'Monthly', value: '12' }, { label: 'Daily', value: '365' },
    ]},
    { key: 'years', label: 'Years', default: '1', slider: { min: 1, max: 40, step: 1 } },
  ],
  outputs: [
    { key: 'apy', label: 'APY (effective rate)', highlight: true },
    { key: 'final', label: 'Final balance' },
    { key: 'interest', label: 'Interest earned' },
  ],
  compute: (v, locale) => {
    // 严格解析:空串/非法输入返回 NaN,走错误提示而非被折叠成 0 静默出结果
    const p = toNumStrict(v.principal)
    const r = toNumStrict(v.apr) / 100
    const n = Number(v.compound)
    const t = toNumStrict(v.years)
    if (isNaN(p) || isNaN(r) || isNaN(t)) {
      return {
        apy: `⚠️ ${tui('apy-calculator', locale, 'errInvalidInput', 'Enter valid numbers in all fields')}`,
        final: '—',
        interest: '—',
      }
    }
    // 防御:复利频次来自下拉框,正常值恒为 1/4/12/365;旧分享链接或手改 URL
    // 可能带入 'monthly' 之类非法值 → Number() 为 NaN,此前会静默算出 '—'
    if (!isFinite(n) || n <= 0) {
      return {
        apy: `⚠️ ${tui('apy-calculator', locale, 'errInvalidInput', 'Enter valid numbers in all fields')}`,
        final: '—',
        interest: '—',
      }
    }
    // 负本金/负 APR/负年限会算出无意义结果(如 apr=-100 → apy=-100%),与同文件
    // compound-interest 保持一致直接拦截
    if (p < 0 || r < 0 || t < 0) {
      return {
        apy: `⚠️ ${tui('apy-calculator', locale, 'errNonNegative', 'Principal, rate, and years cannot be negative')}`,
        final: '—',
        interest: '—',
      }
    }
    const apy = Math.pow(1 + r / n, n) - 1
    const final = p * Math.pow(1 + r / n, n * t)
    return {
      apy: `${fmtNum(apy * 100, 3)}%`,
      final: fmtUSD(final),
      interest: fmtUSD(final - p),
    }
  },
  note: '🏦 APY (Annual Percentage Yield) accounts for compounding. APY > APR when compounding more than once a year.',
  chart: { kind: 'series', title: 'Growth Over Time' },
  // 增长曲线:封闭式 FV = P(1+r/n)^(nt) 逐年采样;principal 恒定线 + 余额曲线
  series: (v) => {
    const p = toNumStrict(v.principal)
    const r = toNumStrict(v.apr) / 100
    const n = Number(v.compound)
    const t = Math.round(toNumStrict(v.years))
    if (isNaN(p) || isNaN(r) || isNaN(t) || p <= 0 || r < 0 || t <= 0 || t > 100 || !(n > 0)) return null
    const balance: number[] = []
    const xLabels: string[] = []
    for (let y = 0; y <= t; y++) {
      balance.push(p * Math.pow(1 + r / n, n * y))
      xLabels.push(`Y${y}`)
    }
    return {
      xLabels,
      lines: [
        { key: 'principal', label: 'Principal', color: 'var(--chart-coral)', points: xLabels.map(() => p) },
        { key: 'balance', label: 'Balance', color: 'var(--chart-teal)', points: balance, area: true },
      ],
      highlightBetween: { a: 'principal', b: 'balance', label: 'Interest earned' },
      formatY: (n2) => fmtUSD(n2, 0),
    }
  },
})
