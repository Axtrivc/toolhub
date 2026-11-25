'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { primeFactorizationCalculatorL10n } from '@/lib/i18n/tools-l10n/prime-factorization-calculator'
import { PRIME_MAX } from './batch7Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'prime-factorization-calculator': primeFactorizationCalculatorL10n })

// 质因数分解
export const PrimeFactorizationCalculatorClient = makeCalculatorClient({
  slug: 'prime-factorization-calculator',
  l10n: primeFactorizationCalculatorL10n,
  inputs: [{ key: 'n', label: 'Number to factor', default: '360' }],
  outputs: [{ key: 'factors', label: 'Prime factorization', highlight: true }],
  compute: (v, locale) => {
    // 同 prime-checker 的守卫模式:Number 直析(不经 toNum,"1e999" 折叠成 0 会绕过守卫),
    // 再拦 n > 1e12(试除 √1e12 = 1e6 次迭代以内,毫秒级;更大的输入会卡死页面);
    // 空输入 → 占位(否则空串折叠成 0,误触发「≥ 2」红卡)
    if (!v.n.trim()) return { factors: '—' }
    const raw = Number(v.n)
    if (!isFinite(raw) || raw > PRIME_MAX) {
      return { factors: `⚠️ ${tui('prime-factorization-calculator', locale, 'errTooBig', 'Enter a number ≤ 1,000,000,000,000 (10¹²)')}` }
    }
    // 与 combination/permutation 同口径:非整数直接提示,不再静默取整
    if (!Number.isInteger(raw)) {
      return { factors: `⚠️ ${tui('prime-factorization-calculator', locale, 'errIntegers', 'Enter a whole number')}` }
    }
    let n = raw
    if (n < 2) return { factors: `⚠️ ${tui('prime-factorization-calculator', locale, 'errMinTwo', 'Enter a number ≥ 2')}` }
    const factors: number[] = []
    let d = 2
    while (n > 1) {
      while (n % d === 0) { factors.push(d); n /= d }
      d++
      if (d * d > n && n > 1) { factors.push(n); break }
    }
    // 美化输出:2³ × 3² × 5
    const counts: Record<number, number> = {}
    factors.forEach((f) => (counts[f] = (counts[f] || 0) + 1))
    const sup = (e: number) => e === 1 ? '' : e.toString().split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')
    const str = Object.entries(counts).map(([base, exp]) => `${base}${sup(exp)}`).join(' × ')
    return { factors: str || '—' }
  },
  note: '🧮 Every integer > 1 has a unique prime factorization (Fundamental Theorem of Arithmetic).',
})
