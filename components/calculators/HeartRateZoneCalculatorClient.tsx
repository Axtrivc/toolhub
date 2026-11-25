'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNum } from '@/lib/format'
import { HeartRateZoneCalculatorL10n } from '@/lib/i18n/tools-l10n/heart-rate-zone-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'heart-rate-zone-calculator': HeartRateZoneCalculatorL10n })

// ── 摊销明细表生成器(工厂输出 + 客户端表格)──


// ── 心率区间(Karvonen)──
export const HeartRateZoneCalculatorClient = makeCalculatorClient({
  slug: 'heart-rate-zone-calculator',
  l10n: HeartRateZoneCalculatorL10n,
  // 2 个非敏感数值输入,训练区间场景可分享/复访(B3)
  urlState: true,
  inputs: [
    { key: 'age', label: 'Age', default: '30', slider: { min: 10, max: 100, step: 1 } },
    { key: 'resting', label: 'Resting heart rate', suffix: 'bpm', default: '60', slider: { min: 40, max: 100, step: 1 } },
  ],
  outputs: [
    { key: 'max', label: 'Est. max heart rate' },
    { key: 'z1', label: 'Zone 1 · Recovery', sublabel: '50-60% HRR' },
    { key: 'z2', label: 'Zone 2 · Aerobic base', highlight: true, sublabel: '60-70% HRR' },
    { key: 'z3', label: 'Zone 3 · Tempo', sublabel: '70-80% HRR' },
    { key: 'z4', label: 'Zone 4 · Threshold', sublabel: '80-90% HRR' },
    { key: 'z5', label: 'Zone 5 · VO2 max', sublabel: '90-100% HRR' },
  ],
  compute: (v, locale) => {
    const age = toNum(v.age)
    const resting = toNum(v.resting)
    if (!Number.isInteger(age) || age < 10 || age > 100 || resting < 30 || resting > 120) {
      // 错误串须落在 highlight 输出(z2)上,工厂才会渲染红卡错误态;文案说明该填什么(D2)
      return { max: '—', z1: '—', z2: `⚠️ ${tui('heart-rate-zone-calculator', locale, 'errInvalidInput', 'Enter a valid age (10-100) and resting HR (30-120)')}`, z3: '—', z4: '—', z5: '—' }
    }
    const max = 220 - age
    const zone = (lo: number, hi: number) =>
      `${Math.round(resting + (max - resting) * lo)}–${Math.round(resting + (max - resting) * hi)} bpm`
    return {
      max: `${max} bpm`,
      z1: zone(0.5, 0.6),
      z2: zone(0.6, 0.7),
      z3: zone(0.7, 0.8),
      z4: zone(0.8, 0.9),
      z5: `${Math.round(resting + (max - resting) * 0.9)}–${max} bpm`,
    }
  },
  chart: { kind: 'series', title: 'Training zone ladder' },
  series: (v) => {
    const age = toNum(v.age), resting = toNum(v.resting)
    if (!Number.isInteger(age) || age < 10 || age > 100 || resting < 30 || resting > 120) return null
    const max = 220 - age
    const at = (p: number) => Math.round(resting + (max - resting) * p)
    const edges = [0.5, 0.6, 0.7, 0.8, 0.9, 1]
    return {
      xLabels: ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'],
      lines: [
        { key: 'lower', label: 'Zone lower bound', color: 'var(--chart-coral)', points: edges.slice(0, 5).map((e) => at(e)) },
        { key: 'upper', label: 'Zone upper bound', color: 'var(--chart-teal)', points: edges.slice(1).map((e) => at(e)), area: true },
      ],
      formatY: (n) => `${Math.round(n)} bpm`,
    }
  },
  note: '❤️ Karvonen zones use heart-rate reserve (max − resting), which personalizes intensity far better than raw % of max. Measure resting HR right after waking. Zone 2 builds aerobic base — most training time belongs there.',
})
