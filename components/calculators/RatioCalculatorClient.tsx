'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { ratioCalculatorL10n } from '@/lib/i18n/tools-l10n/ratio-calculator'
import { gcd } from './batch3Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { toNumStrict } from '@/lib/format'

const tui = makeRegistryTui({ 'ratio-calculator': ratioCalculatorL10n })

export const RatioCalculatorClient = makeCalculatorClient({
  slug: 'ratio-calculator',
  l10n: ratioCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'a', label: 'A', default: '3', placeholder: 'Leave blank to solve', slider: { min: 1, max: 100, step: 1 } },
    { key: 'b', label: 'B', default: '4', placeholder: 'Leave blank to solve', slider: { min: 1, max: 100, step: 1 } },
    { key: 'c', label: 'C', default: '9', placeholder: 'Leave blank to solve', slider: { min: 1, max: 100, step: 1 } },
    { key: 'd', label: 'D', default: '', placeholder: 'Leave blank to solve', slider: { min: 1, max: 100, step: 1 } },
  ],
  outputs: [
    { key: 'ratio', label: 'Proportion A : B = C : D', highlight: true },
    { key: 'd', label: 'D =' },
  ],
  outputsForValues: (v) => {
    const blanks = (['a', 'b', 'c', 'd'] as const).filter((k) => String(v[k] ?? '').trim() === '')
    const target = blanks.length === 1 ? blanks[0].toUpperCase() : blanks.length === 0 ? 'D' : null
    return [
      { key: 'ratio', label: 'Proportion A : B = C : D', highlight: true },
      { key: 'd', label: target ? `Solved ${target} =` : 'Solved value' },
    ]
  },
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('ratio-calculator', locale, key, fb)
    const keys = ['a', 'b', 'c', 'd'] as const
    const blanks = keys.filter((k) => String(v[k] ?? '').trim() === '')
    const fail = (msg: string) => ({ ratio: `⚠️ ${msg}`, d: '—' })
    if (blanks.length > 1) return fail(T('errTooManyBlank', 'Leave exactly one of A, B, C, D blank to solve for it'))
    const nums: Record<string, number> = {}
    for (const k of keys) {
      if (k === blanks[0]) continue
      const n = toNumStrict(String(v[k]).trim())
      if (!Number.isFinite(n)) return fail(T('errNumber', 'Enter valid numbers in the other three fields'))
      nums[k] = n
    }
    let a = nums.a ?? 0, b = nums.b ?? 0, c = nums.c ?? 0, d = nums.d ?? 0
    const blank = blanks[0]
    if (blank === 'a') {
      if (d === 0) return fail(T('errZeroDiv', 'D cannot be 0 when solving for A'))
      a = (b * c) / d
    } else if (blank === 'b') {
      if (c === 0) return fail(T('errZeroDiv', 'C cannot be 0 when solving for B'))
      b = (a * d) / c
    } else if (blank === 'c') {
      if (b === 0) return fail(T('errZeroDiv', 'B cannot be 0 when solving for C'))
      c = (a * d) / b
    } else {
      if (a === 0) return fail(T('errZeroDiv', 'A cannot be 0 when solving for D'))
      d = (b * c) / a
    }
    if (blanks.length === 0) {
      // 四项都填了:给出比例化简与按 C:D 推出的期望 D
      if (a === 0) return fail(T('errZeroDiv', 'A cannot be 0'))
      const expectedD = (b * c) / a
      return {
        ratio: `${fmtNum(a, 4)} : ${fmtNum(b, 4)} vs ${fmtNum(c, 4)} : ${fmtNum(d, 4)}`,
        d: fmtNum(expectedD, 4),
      }
    }
    return {
      ratio: `${fmtNum(a, 4)} : ${fmtNum(b, 4)} = ${fmtNum(c, 4)} : ${fmtNum(d, 4)}`,
      d: fmtNum(blank === 'a' ? a : blank === 'b' ? b : blank === 'c' ? c : d, 4),
    }
  },
  chart: { kind: 'compare', title: 'A : B vs C : D' },
  compare: (v) => {
    let a = toNum(v.a), b = toNum(v.b), c = toNum(v.c), d = toNum(v.d)
    if (String(v.a ?? '').trim() === '') a = b && c && d ? (b * c) / d : NaN
    if (String(v.b ?? '').trim() === '') b = a && c && d ? (a * d) / c : NaN
    if (String(v.c ?? '').trim() === '') c = a && b && d ? (a * d) / b : NaN
    if (String(v.d ?? '').trim() === '') d = a && b ? (b * c) / a : NaN
    if (!(a > 0) || !(b > 0) || !(c >= 0) || !(d >= 0)) return null
    return {
      rows: [
        { label: 'A : B', segments: [
          { label: 'A', value: a, color: 'var(--chart-coral)' },
          { label: 'B', value: b, color: 'var(--chart-pale)' },
        ] },
        { label: 'C : D', segments: [
          { label: 'C', value: c, color: 'var(--chart-teal)' },
          { label: 'D', value: d, color: 'var(--chart-pale)' },
        ] },
      ],
      formatTotal: (n) => fmtNum(n, 1),
    }
  },
  note: '⚖️ Leave any one of A, B, C, or D blank to solve for that term of A : B = C : D (A·D = B·C). Example: A=3, B=4, C=9, D blank → D = 4 × 9 ÷ 3 = 12.',
})
