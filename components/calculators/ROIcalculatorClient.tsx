'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum } from '@/lib/format'
import { roiCalculatorL10n } from '@/lib/i18n/tools-l10n/roi-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'roi-calculator': roiCalculatorL10n })

export const ROIcalculatorClient = makeCalculatorClient({
  slug: 'roi-calculator',
  l10n: roiCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'initial', label: 'Initial investment', suffix: '$', default: '10000', slider: { min: 0, max: 100000, step: 500 } },
    { key: 'final', label: 'Final value', suffix: '$', default: '13500', slider: { min: 0, max: 200000, step: 500 } },
    { key: 'years', label: 'Years held', default: '3', slider: { min: 1, max: 30, step: 1 } },
  ],
  outputs: [
    { key: 'roi', label: 'Total ROI', highlight: true },
    { key: 'annualized', label: 'Annualized return' },
    { key: 'profit', label: 'Profit' },
  ],
  compute: (v, locale) => {
    const initial = toNum(v.initial)
    const final = toNum(v.final)
    const years = toNum(v.years)
    // 初始投资 ≤ 0 时 ROI/年化在数学上未定义,给友好错误而不是误导性的 0.00%
    if (initial <= 0) {
      return {
        roi: `⚠️ ${tui('roi-calculator', locale, 'errInitial', 'Initial investment must be greater than 0')}`,
        annualized: '—',
        profit: '—',
      }
    }
    const profit = final - initial
    const roi = (profit / initial) * 100
    const annualized = years > 0
      ? (Math.pow(final / initial, 1 / years) - 1) * 100
      : 0
    return {
      roi: `${fmtNum(roi, 2)}%`,
      annualized: `${fmtNum(annualized, 2)}%`,
      profit: fmtUSD(profit, 0),
    }
  },
  chart: { kind: 'compare', title: 'Initial vs final value' },
  compare: (v) => {
    const initial = toNum(v.initial), final = toNum(v.final)
    if (!(initial >= 0) || !(final >= 0)) return null
    const profit = final - initial
    if (profit >= 0) {
      return {
        rows: [
          { label: 'Final value', segments: [
            { label: 'Initial investment', value: initial, color: 'var(--chart-coral)' },
            { label: 'Profit', value: profit, color: 'var(--chart-teal)' },
          ] },
        ],
        formatTotal: (n) => fmtUSD(n, 0),
      }
    }
    return {
      rows: [
        { label: 'Final value', segments: [{ label: 'Final value', value: final, color: 'var(--chart-ink)' }] },
        { label: 'Loss', segments: [{ label: 'Loss', value: -profit, color: 'var(--chart-amber)' }] },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  note: '📈 ROI = total return. Annualized = yearly average (CAGR). For stocks & real estate.',
})
