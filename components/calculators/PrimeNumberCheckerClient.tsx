'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { primeNumberCheckerL10n } from '@/lib/i18n/tools-l10n/prime-number-checker'
import { PRIME_MAX } from './batch7Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'prime-number-checker': primeNumberCheckerL10n })

// 质数检查器
export const PrimeNumberCheckerClient = makeCalculatorClient({
  slug: 'prime-number-checker',
  l10n: primeNumberCheckerL10n,
  inputs: [{ key: 'n', label: 'Number to check', default: '97' }],
  outputs: [
    { key: 'isPrime', label: 'Is prime?', highlight: true },
    { key: 'next', label: 'Next prime' },
    { key: 'prev', label: 'Previous prime' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('prime-number-checker', locale, key, fb)
    // 先看原始值(Number 直析,不经 toNum:"1e999" 折叠成 0 会绕过大数守卫);
    // 空输入 → 占位(否则空串折叠成 0,直接给出「不是质数/下一个质数是 2」的假答案)
    if (!v.n.trim()) return { isPrime: '—', next: '—', prev: '—' }
    const raw = Number(v.n)
    if (!isFinite(raw)) {
      return { isPrime: `⚠️ ${T('errTooBig', 'Enter a number ≤ 1,000,000,000,000 (10¹²)')}`, next: '—', prev: '—' }
    }
    // 与 combination/permutation 同口径:非整数直接提示,不再静默取整(97.9 被当成 97 回答)
    if (!Number.isInteger(raw)) {
      return { isPrime: `⚠️ ${T('errIntegers', 'Enter a whole number')}`, next: '—', prev: '—' }
    }
    const n = raw
    if (n < 2) return { isPrime: T('noUnder2', 'No (primes start at 2)'), next: '2', prev: '—' }
    if (n > PRIME_MAX) {
      return { isPrime: `⚠️ ${T('errTooBig', 'Enter a number ≤ 1,000,000,000,000 (10¹²)')}`, next: '—', prev: '—' }
    }
    const check = (x: number) => {
      if (x < 2) return false
      if (x === 2) return true
      if (x % 2 === 0) return false
      for (let i = 3; i * i <= x; i += 2) if (x % i === 0) return false
      return true
    }
    // 大数处素数间隙可达数百上千,逐候选试除最坏 ~1e9 次迭代会冻结页面;
    // 距离上限 ±1000(1e12 处平均间隙仅 ~27)内找不到就显示 —
    const GAP_LIMIT = 1000
    let next = n + 1
    while (next - n <= GAP_LIMIT && next < PRIME_MAX && !check(next)) next++
    const hasNext = next - n <= GAP_LIMIT && next < PRIME_MAX
    let prev = n - 1
    while (n - prev <= GAP_LIMIT && prev >= 2 && !check(prev)) prev--
    const hasPrev = n - prev <= GAP_LIMIT && prev >= 2
    return {
      isPrime: check(n)
        ? T('yesPrime', 'Yes — {n} is prime').replace('{n}', String(n))
        : T('noNotPrime', 'No — {n} is not prime').replace('{n}', String(n)),
      next: hasNext ? String(next) : '—',
      prev: hasPrev ? String(prev) : T('none', 'None'),
    }
  },
  note: '🔢 A prime is divisible only by 1 and itself. Primes are the building blocks of cryptography (RSA).',
})
