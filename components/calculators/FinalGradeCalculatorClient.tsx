'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { finalGradeCalculatorL10n } from '@/lib/i18n/tools-l10n/final-grade-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'final-grade-calculator': finalGradeCalculatorL10n })

export const FinalGradeCalculatorClient = makeCalculatorClient({
  slug: 'final-grade-calculator',
  l10n: finalGradeCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'current', label: 'Current grade', suffix: '%', default: '85' },
    { key: 'goal', label: 'Target grade', suffix: '%', default: '90' },
    { key: 'finalWeight', label: 'Final exam weight', suffix: '%', default: '25' },
  ],
  outputs: [{ key: 'needed', label: 'Score needed on final', highlight: true }],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('final-grade-calculator', locale, key, fb)
    const current = toNum(v.current)
    const goal = toNum(v.goal)
    const w = toNum(v.finalWeight) / 100
    if (w <= 0) return { needed: `⚠️ ${T('errWeight', 'Final exam weight must be greater than 0%')}` }
    const needed = (goal - current * (1 - w)) / w
    if (needed <= 0) return { needed: T('alreadyAchieved', '🎉 Already achieved — any score keeps your target') }
    return {
      needed: needed > 100
        ? `⚠️ ${fmtNum(needed, 1)}% — ${T('impossible', 'impossible')}`
        : `${fmtNum(needed, 1)}%`,
    }
  },
  note: '🎓 Solves for the final exam score needed to reach your target grade. If over 100%, the goal is unreachable.',
  chart: {
    kind: 'gauge',
    title: 'How Reachable Is Your Goal?',
    valueKey: 'needed',
    min: 0,
    max: 150,
    formatValue: (n) => `${n.toFixed(1)}%`,
    zones: [
      { upTo: 70, color: 'var(--chart-teal)', label: 'Comfortable' },
      { upTo: 100, color: 'var(--chart-amber)', label: 'Tight but doable' },
      { upTo: 150, color: 'var(--chart-ink)', label: 'Needs over 100%' },
    ],
  },
})
