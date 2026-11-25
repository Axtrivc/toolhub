'use client'

import { useState } from 'react'
import { CopyButton } from '../CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { randomNumberGeneratorL10n } from '@/lib/i18n/tools-l10n/random-number-generator'

const tui = makeRegistryTui({ 'random-number-generator': randomNumberGeneratorL10n })

// 编码/解码双向工具(Base64 / URL / HTML)已迁移到 ./encoderTools.tsx
// (内置 Mode Toggle,各 encode/decode 路由复用同一组件)。

/**
 * 8 个开发者/Web 工具 - 补齐到 60 个
 * 全部对应真实高频搜索词,非凑数
 */

// ── 1. 随机数生成器(独立交互)──

/**
 * [loInt, hiInt] 区间均匀随机整数。
 * 优先 crypto.getRandomValues + 拒绝采样(丢弃会造成取模偏差的高位值);
 * crypto 不可用或区间超出 32 位范围时回退 Math.random(非密码学随机)。
 */
function secureRandomInt(loInt: number, range: number): number {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
  if (c && typeof c.getRandomValues === 'function' && range <= 0x100000000) {
    const buf = new Uint32Array(1)
    // 只接受 [0, limit) 内的值再取模,保证分布均匀(拒绝采样)
    const limit = Math.floor(0x100000000 / range) * range
    do {
      c.getRandomValues(buf)
    } while (buf[0] >= limit)
    return (buf[0] % range) + loInt
  }
  // 回退:仅在 crypto 不可用(或区间 > 2^32)时走到这里
  return Math.floor(Math.random() * range) + loInt
}

export function RandomNumberGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('random-number-generator', locale, key, fb)
  const [min, setMin] = useState('1')
  const [max, setMax] = useState('100')
  const [count, setCount] = useState('1')
  const [result, setResult] = useState('')
  const [unique, setUnique] = useState(false)

  const generate = () => {
    // 显式校验非法输入(Number() 对 'e'/'-' 得 NaN,守卫会漏);
    // 空串 Number('')===0 会被静默折叠成 0,同样显式判非法,
    // 避免在 unique 模式下进入 while 死循环导致标签页冻结。
    const lo = min.trim() === '' ? NaN : Number(min)
    const hi = max.trim() === '' ? NaN : Number(max)
    const n = count.trim() === '' ? NaN : Number(count)
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || !Number.isFinite(n)) {
      setResult(L('invalidNumbersError', '⚠️ Please enter valid numbers for Min, Max, and Count'))
      return
    }
    if (!Number.isInteger(n)) {
      setResult(L('countIntegerError', '⚠️ Count must be a whole number'))
      return
    }
    if (n < 1) {
      setResult(L('countAtLeastOneError', '⚠️ Count must be at least 1'))
      return
    }
    if (n > 1000) {
      // 不再静默截断:明确提示上限,避免「要 5000 个只给了 1000 个」
      setResult(L('countMaxError', '⚠️ Count is capped at 1000'))
      return
    }
    const loInt = Math.ceil(lo)
    const hiInt = Math.floor(hi)
    if (loInt > hiInt) { setResult(L('minLteMaxError', '⚠️ Min must be ≤ Max')); return }
    const range = hiInt - loInt + 1
    const limit = n
    if (unique && limit > range) {
      setResult(
        L('cantPickUniqueError', '⚠️ Can\'t pick {limit} unique numbers from a range of {range}')
          .replace('{limit}', String(limit))
          .replace('{range}', String(range)),
      )
      return
    }
    const picked = new Set<number>()
    const out: number[] = []
    while (out.length < limit) {
      const r = secureRandomInt(loInt, range)
      if (unique) { if (!picked.has(r)) { picked.add(r); out.push(r) } }
      else out.push(r)
    }
    setResult(out.join(', '))
  }

  return (
    // form 包裹:D3 输入 Min/Max/Count 后按 Enter 直接触发生成(移动端免点击)
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        generate()
      }}
    >
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-3" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <div>
          <label htmlFor="rng-min" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('min', 'Min')}</label>
          <input id="rng-min" type="number" value={min} onChange={(e) => setMin(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-600 dark:bg-slate-800/50 dark:text-slate-100" />
        </div>
        <div>
          <label htmlFor="rng-max" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('max', 'Max')}</label>
          <input id="rng-max" type="number" value={max} onChange={(e) => setMax(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-600 dark:bg-slate-800/50 dark:text-slate-100" />
        </div>
        <div>
          <label htmlFor="rng-count" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('howMany', 'How many')}</label>
          <input id="rng-count" type="number" value={count} onChange={(e) => setCount(e.target.value)} min="1" className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-600 dark:bg-slate-800/50 dark:text-slate-100" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
        <input type="checkbox" checked={unique} onChange={(e) => setUnique(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600 dark:border-slate-600" />
        {L('noRepeats', 'No repeats (unique numbers)')}
      </label>
      <div className="flex gap-3">
        <button type="submit" className="btn btn-primary">{L('generate', '🎲 Generate')}</button>
        <CopyButton value={result} disabled={!result} />
      </div>
      <div role="status" aria-live="polite" className="rounded-lg border-2 p-4" style={{ borderColor: 'rgb(var(--primary) / 0.3)', backgroundColor: 'rgb(var(--primary) / 0.06)' }}>
        <code className="font-mono text-lg" style={{ color: 'rgb(var(--primary))' }}>{result || L('clickGenerateHint', 'Click Generate to roll')}</code>
      </div>
    </form>
  )
}
