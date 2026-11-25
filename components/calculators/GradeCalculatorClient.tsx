'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { gradeCalculatorL10n } from '@/lib/i18n/tools-l10n/grade-calculator'

export const GradeCalculatorClient = makeCalculatorClient({
  slug: 'grade-calculator',
  l10n: gradeCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'earned', label: 'Points earned', default: '85' },
    { key: 'possible', label: 'Points possible', default: '100' },
  ],
  outputs: [
    { key: 'pct', label: 'Percentage', highlight: true },
    { key: 'grade', label: 'Letter grade' },
  ],
  compute: (v) => {
    const earned = toNum(v.earned)
    const possible = toNum(v.possible)
    if (possible === 0) return { pct: '—', grade: '—' }
    const pct = (earned / possible) * 100
    let grade: string
    if (pct >= 90) grade = 'A'
    else if (pct >= 80) grade = 'B'
    else if (pct >= 70) grade = 'C'
    else if (pct >= 60) grade = 'D'
    else grade = 'F'
    return { pct: `${fmtNum(pct, 1)}%`, grade }
  },
  note: '📚 Standard US letter grade scale. Some schools use +/- (B+, B, B-); this uses the basic A-F.',
  chart: {
    kind: 'gauge',
    title: 'Where You Land',
    valueKey: 'pct',
    min: 0,
    max: 100,
    formatValue: (n) => `${n.toFixed(1)}%`,
    zones: [
      { upTo: 60, color: 'var(--chart-ink)', label: 'F' },
      { upTo: 70, color: 'var(--chart-coral)', label: 'D' },
      { upTo: 80, color: 'var(--chart-amber)', label: 'C' },
      { upTo: 90, color: 'var(--chart-coral)', label: 'B' },
      { upTo: 100, color: 'var(--chart-teal)', label: 'A' },
    ],
  },
})
