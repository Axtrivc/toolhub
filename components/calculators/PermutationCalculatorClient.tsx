'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNum } from '@/lib/format'
import { permutationCalculatorL10n } from '@/lib/i18n/tools-l10n/permutation-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'permutation-calculator': permutationCalculatorL10n })

// 排列数计算器(P(n,r))
export const PermutationCalculatorClient = makeCalculatorClient({
  slug: 'permutation-calculator',
  l10n: permutationCalculatorL10n,
  inputs: [
    { key: 'n', label: 'Total items (n)', default: '5', slider: { min: 1, max: 25, step: 1 } },
    { key: 'r', label: 'Arrange (r)', default: '3', slider: { min: 1, max: 25, step: 1 } },
  ],
  outputs: [
    { key: 'result', label: 'Permutations P(n,r)', highlight: true },
    { key: 'formula', label: 'Formula' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('permutation-calculator', locale, key, fb)
    // 空输入 → 占位(避免空串折叠成 0 后给出 P(0,0)=1 的假答案)
    if (!v.n.trim() || !v.r.trim()) return { result: '—', formula: '—' }
    const n = toNum(v.n)
    const r = toNum(v.r)
    // 非整数直接提示,不再静默取整
    if (!Number.isInteger(n) || !Number.isInteger(r)) {
      return { result: `⚠️ ${T('errIntegers', 'Enter whole numbers for n and r')}`, formula: '—' }
    }
    if (r > n || n < 0 || r < 0) return { result: `⚠️ ${T('errRange', 'Need 0 ≤ r ≤ n')}`, formula: '—' }
    // BigInt 连乘:P(19,19) ≈ 1.2×10¹⁷ 起浮点已丢精度,更大溢出为 Infinity
    if (n > 10000) {
      return { result: `⚠️ ${T('errTooBig', 'Enter n ≤ 10,000 (result too large to display)')}`, formula: '—' }
    }
    let result = 1n
    for (let i = 0; i < r; i++) result *= BigInt(n - i)
    return {
      result: result.toLocaleString('en-US'),
      formula: `P(${n},${r}) = ${n}! / ${(n - r)}!`,
    }
  },
  note: '🎰 Permutations: arranging r items from n, order matters. Password possibilities use this.',
})
