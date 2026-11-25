'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { fractionCalculatorL10n } from '@/lib/i18n/tools-l10n/fraction-calculator'
import { gcd } from './batch3Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'fraction-calculator': fractionCalculatorL10n })

// ── 数学类 ──

export const FractionCalculatorClient = makeCalculatorClient({
  slug: 'fraction-calculator',
  l10n: fractionCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'num1', label: 'Numerator 1', default: '1', slider: { min: -20, max: 20, step: 1 } },
    { key: 'den1', label: 'Denominator 1', default: '2', slider: { min: 1, max: 20, step: 1 } },
    { key: 'op', label: 'Operation', default: 'add', options: [
      { label: '+ (Add)', value: 'add' },
      { label: '− (Subtract)', value: 'sub' },
      { label: '× (Multiply)', value: 'mul' },
      { label: '÷ (Divide)', value: 'div' },
    ]},
    { key: 'num2', label: 'Numerator 2', default: '1', slider: { min: -20, max: 20, step: 1 } },
    { key: 'den2', label: 'Denominator 2', default: '3', slider: { min: 1, max: 20, step: 1 } },
  ],
  outputs: [
    { key: 'result', label: 'Result (fraction)', highlight: true },
    { key: 'decimal', label: 'As decimal' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('fraction-calculator', locale, key, fb)
    const a = toNum(v.num1)
    const b = toNum(v.den1)
    const c = toNum(v.num2)
    const d = toNum(v.den2)
    if (b === 0 || d === 0) return { result: `⚠️ ${T('errDenominator', 'Denominator cannot be 0')}`, decimal: '—' }
    if (v.op === 'div' && b * c === 0) {
      // 除法 a/b ÷ c/d = a·d / (b·c):c=0 是「除以 0」;a=0 时结果恒 0,直接短路
      if (c === 0) return { result: `⚠️ ${T('errDivideByZero', 'Cannot divide by 0')}`, decimal: '—' }
      return { result: '0', decimal: '0.0000' }
    }
    let num: number, den: number
    switch (v.op) {
      case 'add': num = a * d + c * b; den = b * d; break
      case 'sub': num = a * d - c * b; den = b * d; break
      case 'mul': num = a * c; den = b * d; break
      case 'div': num = a * d; den = b * c; break
      default: num = 0; den = 1
    }
    // 超大手输(如分子 1e300 × 1e300)会让结果溢出为 Infinity,
    // 后续 gcd/floor/mod 会拼出 "Infinity NaN/1" 级垃圾串,先拦截
    if (!isFinite(num) || !isFinite(den)) {
      return { result: `⚠️ ${T('errOverflow', 'Numbers too large — try smaller values')}`, decimal: '—' }
    }
    const g = gcd(Math.abs(num), Math.abs(den))
    // num===0 时结果恒为 0,不得继承异号负号(否则显示 "-0")
    const sign = num !== 0 && (num < 0) !== (den < 0) ? '-' : ''
    num = Math.abs(num)
    den = Math.abs(den)
    const whole = Math.floor(num / den)
    const rem = num % den
    let result: string
    if (rem === 0) result = `${sign}${whole}`
    else if (whole === 0) result = `${sign}${rem / g}/${den / g}`
    else result = `${sign}${whole} ${rem / g}/${den / g}`
    const decimal = ((num / den) * (sign ? -1 : 1)).toFixed(4)
    return { result, decimal }
  },
  chart: { kind: 'compare', title: 'Fraction sizes' },
  compare: (v) => {
    const val = (n: string, d: string) => toNum(d) === 0 ? NaN : toNum(n) / toNum(d)
    const f1 = val(v.num1, v.den1), f2 = val(v.num2, v.den2)
    let result: number
    switch (v.op) {
      case 'add': result = f1 + f2; break
      case 'sub': result = f1 - f2; break
      case 'mul': result = f1 * f2; break
      case 'div': result = f2 === 0 ? NaN : f1 / f2; break
      default: return null
    }
    if (![f1, f2, result].every((n) => isFinite(n) && n >= 0)) return null
    return {
      rows: [
        { label: 'Fraction 1', segments: [{ label: 'Value', value: f1, color: 'var(--chart-coral)' }] },
        { label: 'Fraction 2', segments: [{ label: 'Value', value: f2, color: 'var(--chart-rust)' }] },
        { label: 'Result', segments: [{ label: 'Value', value: result, color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => fmtNum(n, 3),
    }
  },
  note: '➗ Simplifies results to lowest terms. Uses exact fraction arithmetic, not decimals.',
})
