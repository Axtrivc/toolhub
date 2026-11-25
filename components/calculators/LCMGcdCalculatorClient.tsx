'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { lcmGcdCalculatorL10n } from '@/lib/i18n/tools-l10n/lcm-gcd-calculator'
import { gcd } from './batch3Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'lcm-gcd-calculator': lcmGcdCalculatorL10n })

export const LCMGcdCalculatorClient = makeCalculatorClient({
  slug: 'lcm-gcd-calculator',
  l10n: lcmGcdCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'numbers', label: 'Numbers (comma-separated)', default: '12, 18, 24', type: 'text' },
  ],
  outputs: [
    { key: 'gcd', label: 'GCD (greatest common divisor)', highlight: true },
    { key: 'lcm', label: 'LCM (least common multiple)' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('lcm-gcd-calculator', locale, key, fb)
    const tokens = (v.numbers || '').split(/[\s,]+/).filter((s) => s !== '')
    const nums: number[] = []
    const ignored: string[] = []
    let usedAbs = false
    for (const tok of tokens) {
      const n = Number(tok)
      if (Number.isInteger(n) && n !== 0) {
        // 负整数按绝对值参与(GCD/LCM 定义在正整数上)
        if (n < 0) { nums.push(Math.abs(n)); usedAbs = true }
        else nums.push(n)
      } else {
        // 0 与非整数无法参与,收集起来在结果后提示
        ignored.push(tok)
      }
    }
    if (nums.length === 0) {
      return { gcd: `⚠️ ${T('errNoValid', 'Enter whole numbers other than 0 (e.g. 12, 18, 24)')}`, lcm: '—' }
    }
    let g = nums[0]
    for (const n of nums.slice(1)) g = gcd(g, n)
    let l = nums[0]
    for (const n of nums.slice(1)) l = (l * n) / gcd(l, n)
    const warns: string[] = []
    if (ignored.length > 0) warns.push(T('ignoredEntries', 'ignored: {list}').replace('{list}', ignored.join(', ')))
    if (usedAbs) warns.push(T('absUsed', 'negative numbers treated as absolute values'))
    const suffix = warns.length > 0 ? ` ⚠️ ${warns.join('; ')}` : ''
    return { gcd: String(g) + suffix, lcm: String(l) }
  },
  note: '🔢 GCD = largest number dividing all inputs. LCM = smallest number divisible by all inputs.',
})
