'use client'

import { useEffect, useState } from 'react'
import { CalculatorField, CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { selVars } from './batch12bTools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { HmacGeneratorL10n } from '@/lib/i18n/tools-l10n/hmac-generator'

const tui = makeRegistryTui({ 'hmac-generator': HmacGeneratorL10n })

// ── HMAC(SHA-256/384/512 via WebCrypto)──
function bufToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

function bufToB64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin)
}

export function HmacGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('hmac-generator', locale, key, fb)
  const [message, setMessage] = useState('')
  const [secret, setSecret] = useState('')
  const [algo, setAlgo] = useState<'SHA-256' | 'SHA-384' | 'SHA-512'>('SHA-256')
  const [hex, setHex] = useState('')
  const [b64, setB64] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const compute = async () => {
      if (!crypto?.subtle) {
        setError(L('insecureContext', 'WebCrypto requires HTTPS or localhost'))
        return
      }
      if (!message || !secret) { setHex(''); setB64(''); setError(''); return }
      try {
        const enc = new TextEncoder()
        const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: algo }, false, ['sign'])
        const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
        if (!cancelled) { setHex(bufToHex(sig)); setB64(bufToB64(sig)); setError('') }
      } catch (e) {
        if (!cancelled) setError((e as Error).message)
      }
    }
    void compute()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message, secret, algo])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-3" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorField id="hm-msg" type="text" label={L('messageLabel', 'Message')} value={message} onChange={setMessage} placeholder="payload body…" />
        <CalculatorField id="hm-secret" type="password" label={L('secretLabel', 'Secret key')} value={secret} onChange={setSecret} placeholder="whsec_…" />
        <div>
          <label htmlFor="hm-algo" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('algoLabel', 'Algorithm')}</label>
          <select id="hm-algo" value={algo} onChange={(e) => setAlgo(e.target.value as typeof algo)}
            className="w-full rounded-lg border p-3 shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200" style={selVars}>
            {(['SHA-256', 'SHA-384', 'SHA-512'] as const).map((a) => <option key={a} value={a}>HMAC-{a}</option>)}
          </select>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">⚠️ {error}</p>
      )}
      {hex && (
        // ResultCard 自带 role=status(逐卡播报);外层不再包 live,避免嵌套双报
        <div className="space-y-3">
          {/* 长 token(hex/base64):break-all + 缩小字号防撑破宽度;
              传 ReactNode 绕开 AnimatedNumber(哈希串做数字滚动无意义) */}
          <ResultCard
            label="HMAC (hex)"
            value={<span className="block break-all font-mono text-sm leading-relaxed sm:text-base">{hex}</span>}
            highlight
          />
          <ResultCard
            label="HMAC (base64)"
            value={<span className="block break-all font-mono text-sm leading-relaxed sm:text-base">{b64}</span>}
          />
        </div>
      )}
      {hex && (
        <div className="flex gap-3">
          {/* 两个相邻复制按钮加 label 区分编码格式(否则读屏与视觉上都无法分辨) */}
          <CopyButton value={hex} disabled={!hex} label={L('copyHex', 'Copy hex')} />
          <CopyButton value={b64} disabled={!b64} label={L('copyB64', 'Copy base64')} />
        </div>
      )}
      <CalculatorNote>{L('note', '🔐 HMAC ≠ hashing: the signature depends on both message and secret, so an attacker cannot forge it without the key. Computed with native WebCrypto — the secret never leaves this page.')}</CalculatorNote>
    </div>
  )
}
