'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNum } from '@/lib/format'
import { combinationCalculatorL10n } from '@/lib/i18n/tools-l10n/combination-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'combination-calculator': combinationCalculatorL10n })

// 组合数计算器(C(n,r))
export const CombinationCalculatorClient = makeCalculatorClient({
  slug: 'combination-calculator',
  l10n: combinationCalculatorL10n,
  inputs: [
    { key: 'n', label: 'Total items (n)', default: '10', slider: { min: 1, max: 25, step: 1 } },
    { key: 'r', label: 'Choose (r)', default: '3', slider: { min: 1, max: 25, step: 1 } },
  ],
  outputs: [
    { key: 'result', label: 'Combinations C(n,r)', highlight: true },
    { key: 'formula', label: 'Formula' },
    { key: 'odds', label: 'Odds', sublabel: 'Chances of one specific pick' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('combination-calculator', locale, key, fb)
    // 空输入 → 占位(避免空串折叠成 0 后给出 C(0,0)=1 的假答案)
    if (!v.n.trim() || !v.r.trim()) return { result: '—', formula: '—', odds: '—' }
    const n = toNum(v.n)
    const r = toNum(v.r)
    // 非整数直接提示,不再静默取整
    if (!Number.isInteger(n) || !Number.isInteger(r)) {
      return { result: `⚠️ ${T('errIntegers', 'Enter whole numbers for n and r')}`, formula: '—', odds: '—' }
    }
    if (r > n || n < 0 || r < 0) return { result: `⚠️ ${T('errRange', 'Need 0 ≤ r ≤ n')}`, formula: '—', odds: '—' }
    // C(n,r) = n!/(r!(n-r)!):BigInt 逐步乘除(中间值恒为整数),超过 2⁵³ 后
    // 浮点连乘会静默丢失低位数字(C(58,29) 起即不精确),BigInt 保持结果精确
    if (n > 10000) {
      return { result: `⚠️ ${T('errTooBig', 'Enter n ≤ 10,000 (result too large to display)')}`, formula: '—', odds: '—' }
    }
    let result = 1n
    for (let i = 0; i < r; i++) result = (result * BigInt(n - i)) / BigInt(i + 1)
    const resultStr = result.toLocaleString('en-US')
    return {
      result: resultStr,
      formula: `C(${n},${r}) = ${n}! / (${r}! × ${(n - r)}!)`,
      // 彩票式赔率:随机选一组恰好命中 = 1 / C(n,r)
      odds: result > 0n ? T('oddsOneIn', '1 in {c}').replace('{c}', resultStr) : '—',
    }
  },
  note: '🃏 Combinations: choosing r items from n, order doesn\'t matter. Lottery odds use this.',
})
