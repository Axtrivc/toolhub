'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { RomanNumeralConverterL10n } from '@/lib/i18n/tools-l10n/roman-numeral-converter'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'roman-numeral-converter': RomanNumeralConverterL10n })

/**
 * 第九批:2025-08 新增工具(工厂配置驱动)
 * Roman / Pace / Protein / Electricity
 */

// ── 罗马数字转换 ──
// 双向转换不适合工厂的"多输入→多输出"形态?其实很适合:
// 输入 number 或 roman 其一,另一个字段留空,compute 检测哪边有值。
const ROMAN_PAIRS: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
  [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
]

export const RomanNumeralConverterClient = makeCalculatorClient({
  slug: 'roman-numeral-converter',
  l10n: RomanNumeralConverterL10n,
  inputs: [
    { key: 'num', label: 'Number (1-3999)', default: '2026', exclusiveGroup: 'roman-num', slider: { min: 1, max: 3999, step: 1 } },
    { key: 'roman', label: 'Or Roman numeral', type: 'text', default: '', placeholder: 'MMXXVI', exclusiveGroup: 'roman-num' },
  ],
  outputs: [
    { key: 'result', label: 'Converted value', highlight: true },
    { key: 'breakdown', label: 'Breakdown' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('roman-numeral-converter', locale, key, fb)
    const numRaw = v.num.trim()
    const romRaw = v.roman.trim().toUpperCase()
    // 两边都填 → 要求用户只填一边,避免歧义
    if (numRaw && romRaw) {
      return { result: `⚠️ ${T('errBothFilled', 'Fill in only one field')}`, breakdown: '—' }
    }
    // 数字 → 罗马
    if (numRaw) {
      const n = Number(numRaw)
      if (!Number.isInteger(n) || n < 1 || n > 3999) {
        return { result: `⚠️ ${T('errRange', 'Enter a whole number from 1 to 3999')}`, breakdown: '—' }
      }
      let rest = n
      let roman = ''
      const parts: string[] = []
      for (const [val, sym] of ROMAN_PAIRS) {
        while (rest >= val) {
          roman += sym
          rest -= val
          parts.push(sym)
        }
      }
      return { result: roman, breakdown: parts.join(' + ') }
    }
    // 罗马 → 数字
    if (romRaw) {
      if (!/^[MDCLXVI]+$/.test(romRaw)) {
        return { result: `⚠️ ${T('errChars', 'Invalid Roman numeral (use I V X L C D M)')}`, breakdown: '—' }
      }
      const values: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }
      let total = 0
      for (let i = 0; i < romRaw.length; i++) {
        const cur = values[romRaw[i]]
        const next = i + 1 < romRaw.length ? values[romRaw[i + 1]] : 0
        total += cur < next ? -cur : cur
      }
      // 反向校验:规范形式必须能还原出相同字符串(拦截 IIII / VX 等非法组合)
      let check = total
      let canonical = ''
      for (const [val, sym] of ROMAN_PAIRS) {
        while (check >= val) {
          canonical += sym
          check -= val
        }
      }
      if (canonical !== romRaw || total < 1 || total > 3999) {
        const base = T('errNonCanonical', 'Not a valid standard-form numeral')
        const hint = total >= 1 && total <= 3999
          ? ` ${T('errDidYouMean', '(did you mean {c}?)').replace('{c}', canonical)}`
          : ''
        return { result: `⚠️ ${base}${hint}`, breakdown: '—' }
      }
      return { result: String(total), breakdown: `${romRaw} → ${total}` }
    }
    return { result: '—', breakdown: '—' }
  },
  note: '🏛️ Standard Roman numerals use subtraction pairs (IV=4, IX=9). The range is 1-3999 — classical notation has no zero and no way to write larger numbers.',
})
