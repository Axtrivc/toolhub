'use client'

// Adapted from guanmo-ai/ui-moments (MIT) — Tide Progress.
import { TideProgress } from '../motion/TideProgress'
import { useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '../CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { hashGeneratorL10n } from '@/lib/i18n/tools-l10n/hash-generator'

const tui = makeRegistryTui({ 'hash-generator': hashGeneratorL10n })

/** 第八批:编码 + 文本工具 4 个 */

// ── MD5/SHA 哈希生成器 ──
/** SubtleCrypto 支持的全部算法(MD5 不在其列);默认 SHA-256 */
const HASH_ALGOS = ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1'] as const

type HashAlgo = (typeof HASH_ALGOS)[number]

export function HashGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('hash-generator', locale, key, fb)
  const [input, setInput] = useState('Hello World')
  const [algo, setAlgo] = useState<HashAlgo>('SHA-256')
  const [hash, setHash] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const generate = async () => {
    if (!input) return
    setLoading(true)
    setError('')
    try {
      const data = new TextEncoder().encode(input)
      const buf = await crypto.subtle.digest(algo, data)
      const toHex = (buf: ArrayBuffer) =>
        [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
      setHash(toHex(buf))
    } catch {
      // crypto.subtle 仅在安全上下文(https / localhost)可用:失败要可见,不能静默空白
      setHash(null)
      setError(L('cryptoUnavailable', '⚠️ Secure hashing (SubtleCrypto) is not available in this context — open this page over HTTPS or localhost'))
    }
    setLoading(false)
  }

  return (
    // form 包裹:D3 单按钮工具 Enter 直接触发生成(移动端免点击)
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        generate()
      }}
    >
      <div>
        <label htmlFor="hash-input" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">{L('textToHash', 'Text to hash')}</label>
        <textarea
          id="hash-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            // D3:textarea 里裸 Enter 是换行,Ctrl/Enter ⌘Enter 才提交(文本工具惯例)
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault()
              if (!loading && input) generate()
            }
          }}
          rows={4}
          className="w-full rounded-lg border border-slate-300 p-3 font-mono text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-600 dark:bg-slate-800/50 dark:text-slate-100"
        />
      </div>
      <div>
        <label htmlFor="hash-algo" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{L('algorithm', 'Algorithm')}</label>
        <select
          id="hash-algo"
          value={algo}
          onChange={(e) => {
            setAlgo(e.target.value as HashAlgo)
            // 切换算法后旧哈希不再对应所选算法,清空避免误导
            setHash(null)
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        >
          {HASH_ALGOS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>
      <button type="submit" disabled={loading || !input} aria-busy={loading} className="btn btn-primary disabled:opacity-50">
        <span className="inline-grid place-items-center">
          <span className={loading ? 'opacity-0' : ''} style={{ gridArea: '1 / 1' }}>{L('generateHashes', '# Generate Hashes')}</span>
          <span aria-hidden="true" className={`inline-flex items-center gap-2 ${loading ? '' : 'invisible'}`} style={{ gridArea: '1 / 1' }}>
            <span className="h-4 w-4">{loading && <TideProgress />}</span>
            {L('hashing', 'Hashing…')}
          </span>
        </span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">{loading ? L('hashing', 'Hashing…') : ''}</span>
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{error}</p>}
      {hash && (
        <div role="status" aria-live="polite">
          <HashResult
            label={algo}
            value={hash}
            warning={algo === 'SHA-1' ? L('sha1Warning', '⚠️ Collision-broken since 2017 — not safe for signatures/certificates; use for legacy checksums only') : undefined}
          />
        </div>
      )}
      <CalculatorNote>
        {L('note', '🔐 Uses SubtleCrypto API (true cryptographic hashing). Pick SHA-256 (default), SHA-384, or SHA-512 — SHA-1 is cryptographically broken and offered for legacy checksums only.')}
      </CalculatorNote>
    </form>
  )
}

function HashResult({ label, value, warning }: { label: string; value: string; warning?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium uppercase text-muted-ink">{label}</span>
        <CopyButton value={value} label="" />
      </div>
      {warning && <p className="mb-1 text-xs text-amber-600 dark:text-amber-400">{warning}</p>}
      <code className="block break-all font-mono text-xs text-slate-900 dark:text-slate-100">{value}</code>
    </div>
  )
}
