'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { QuadraticEquationSolverL10n } from '@/lib/i18n/tools-l10n/quadratic-equation-solver'
import { f, minus } from './batch31Calculators.shared'

// ── 一元二次方程求解器 ──
export const QuadraticEquationSolverClient = makeCalculatorClient({
  slug: 'quadratic-equation-solver',
  l10n: QuadraticEquationSolverL10n,
  sample: { a: '1', b: '-3', c: '2' },
  urlState: true,
  inputs: [
    { key: 'a', label: 'Coefficient a', default: '1', placeholder: 'x²', slider: { min: -5, max: 5, step: 0.5 } },
    { key: 'b', label: 'Coefficient b', default: '-3', placeholder: 'x', slider: { min: -10, max: 10, step: 0.5 } },
    { key: 'c', label: 'Coefficient c', default: '2', placeholder: 'constant', slider: { min: -10, max: 10, step: 0.5 } },
  ],
  outputs: [
    { key: 'x1', label: 'Root x₁', highlight: true },
    { key: 'x2', label: 'Root x₂' },
    { key: 'discriminant', label: 'Discriminant b² − 4ac' },
    { key: 'vertex', label: 'Vertex (h, k)' },
    { key: 'axis', label: 'Axis of symmetry' },
    { key: 'form', label: 'Factored / vertex form' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(QuadraticEquationSolverL10n, locale, k, fb)
    const a = toNumStrict(v.a), b = toNumStrict(v.b), c = toNumStrict(v.c)
    const blank = { x2: '—', discriminant: '—', vertex: '—', axis: '—', form: '—' }
    if (isNaN(a) || isNaN(b) || isNaN(c)) {
      return { x1: `⚠️ ${L('errNumeric', 'Enter numbers for a, b and c')}`, ...blank }
    }
    // a = 0:退化为一次方程
    if (a === 0) {
      if (b === 0) {
        return { x1: `⚠️ ${L('errDegenerate', 'a and b are both 0 — not an equation in x')}`, ...blank }
      }
      const x = -c / b
      return {
        x1: `${f(x)} (${L('linear', 'linear: single root')})`,
        x2: '—', discriminant: '—', vertex: '—', axis: '—',
        form: `${minus(b)}x ${c >= 0 ? '+' : '−'} ${f(Math.abs(c))} = 0`,
      }
    }
    const disc = b * b - 4 * a * c
    const h = -b / (2 * a)
    const k = c - (b * b) / (4 * a)
    const signed = (root: number) => `x ${root >= 0 ? '−' : '+'} ${f(Math.abs(root))}`
    const lead = (coef: number) => (coef === 1 ? '' : coef === -1 ? '−' : `${f(coef)}`)
    const kSign = k >= 0 ? `+ ${f(k)}` : `− ${f(Math.abs(k))}`
    if (disc > 0) {
      const r1 = (-b + Math.sqrt(disc)) / (2 * a)
      const r2 = (-b - Math.sqrt(disc)) / (2 * a)
      return {
        x1: f(r1),
        x2: f(r2),
        discriminant: `${minus(disc)} (${L('twoRoots', 'two real roots')})`,
        vertex: `(${minus(h)}, ${minus(k)})`,
        axis: `x = ${minus(h)}`,
        form: `${lead(a)}(${signed(Math.max(r1, r2))})(${signed(Math.min(r1, r2))})`,
      }
    }
    if (disc === 0) {
      return {
        x1: f(h),
        x2: `${f(h)} (${L('doubleRoot', 'double root')})`,
        discriminant: `0 (${L('doubleRoot', 'double root')})`,
        vertex: `(${minus(h)}, ${minus(k)})`,
        axis: `x = ${minus(h)}`,
        form: `${lead(a)}(${signed(h)})²`,
      }
    }
    const im = Math.sqrt(-disc) / (2 * a)
    const re = h
    return {
      x1: `${f(re)} + ${f(Math.abs(im))}i`,
      x2: `${f(re)} − ${f(Math.abs(im))}i`,
      discriminant: `${minus(disc)} (${L('complexRoots', 'complex conjugate roots')})`,
      vertex: `(${minus(h)}, ${minus(k)})`,
      axis: `x = ${minus(h)}`,
      form: `${lead(a)}(${signed(h)})² ${kSign}`,
    }
  },
  chart: { kind: 'series', title: 'The parabola y = ax² + bx + c' },
  series: (v) => {
    const a = toNum(v.a), b = toNum(v.b), c = toNum(v.c)
    if (a === 0 && b === 0) return null
    const h = a !== 0 ? -b / (2 * a) : 0
    const offs = [-4, -3, -2, -1, 0, 1, 2, 3, 4]
    return {
      xLabels: offs.map((o) => f(h + o, 1)),
      lines: [
        { key: 'curve', label: 'y = ax² + bx + c', color: 'var(--chart-coral)', points: offs.map((o) => a * (h + o) ** 2 + b * (h + o) + c), area: true },
        { key: 'zero', label: 'y = 0', color: 'var(--chart-muted)', points: offs.map(() => 0), dashed: true },
      ],
    }
  },
  presets: [
    { label: 'Two real roots: x² − 3x + 2', values: { a: '1', b: '-3', c: '2' } },
    { label: 'Double root: x² − 4x + 4', values: { a: '1', b: '-4', c: '4' } },
    { label: 'Complex: x² + x + 1', values: { a: '1', b: '1', c: '1' } },
  ],
  note: '📐 The discriminant b² − 4ac decides everything: positive → two real roots, zero → one double root, negative → a complex conjugate pair. The vertex always sits at x = −b/2a, halfway between the roots when they exist (Vieta: x₁ + x₂ = −b/a, x₁·x₂ = c/a).',
})
