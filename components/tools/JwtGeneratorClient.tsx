'use client'

import { useEffect, useRef, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { selVars } from './batch13Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { JwtGeneratorL10n } from '@/lib/i18n/tools-l10n/jwt-generator'

const tui = makeRegistryTui({ 'jwt-generator': JwtGeneratorL10n })

const taVars = selVars

function b64url(bytes: Uint8Array): string {
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// ── JWT Generator ──
export function JwtGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('jwt-generator', locale, key, fb)
  // 首帧恒为静态内容(不带 iat):Date.now() 放在 useState 初始化里会随构建/加载
  // 时刻变化,静态导出的 SSR HTML 与客户端水合首帧不一致。挂载后且用户未编辑时,
  // 再补一个当下的 iat(与 makeTextTool 的 pristine 门控同款机制)。
  const [header, setHeader] = useState('{\n  "alg": "HS256",\n  "typ": "JWT"\n}')
  const [payload, setPayload] = useState('{\n  "sub": "user-123",\n  "name": "Ada"\n}')
  const payloadPristineRef = useRef(true)
  const [secret, setSecret] = useState('')
  const [token, setToken] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!payloadPristineRef.current) return
    setPayload('{\n  "sub": "user-123",\n  "name": "Ada",\n  "iat": ' + Math.floor(Date.now() / 1000) + '\n}')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const h = JSON.parse(header) as { alg?: string }
        const alg = (h.alg ?? 'HS256').toUpperCase()
        if (!['HS256', 'HS384', 'HS512'].includes(alg)) throw new Error(L('algErr', 'Only HS256/384/512 are supported here'))
        if (!crypto?.subtle) throw new Error(L('insecure', 'WebCrypto requires HTTPS or localhost'))
        JSON.parse(payload)
        const enc = new TextEncoder()
        const signingInput =
          b64url(enc.encode(JSON.stringify(JSON.parse(header)))) + '.' + b64url(enc.encode(JSON.stringify(JSON.parse(payload))))
        if (!secret) { setToken(signingInput + '.'); setError(''); return }
        const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: `SHA-${alg.slice(2)}` }, false, ['sign'])
        const sig = await crypto.subtle.sign('HMAC', key, enc.encode(signingInput))
        if (!cancelled) { setToken(`${signingInput}.${b64url(new Uint8Array(sig))}`); setError('') }
      } catch (e) {
        if (!cancelled) { setError((e as Error).message); setToken('') }
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [header, payload, secret])

  // D1 报错时机:JSON 输到一半(比如刚敲下 "{" 或删了半个字符串)不该立刻红字。
  // 校验本身保持即时(token 照常刷新),仅错误横幅延迟 ~700ms 显示;
  // 持续输入会不断重置计时器,停顿下来才出现,修正后或恢复合法立即消失。
  const [shownError, setShownError] = useState('')
  useEffect(() => {
    if (!error) { setShownError(''); return }
    const id = setTimeout(() => setShownError(error), 700)
    return () => clearTimeout(id)
  }, [error])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="jw-h" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('headerLabel', 'Header (JSON)')}</label>
          <textarea id="jw-h" value={header} onChange={(e) => setHeader(e.target.value)} rows={5} spellCheck={false}
            className="w-full rounded-lg border p-3 font-mono text-xs outline-none transition focus:ring-2" style={taVars} />
        </div>
        <div>
          <label htmlFor="jw-p" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('payloadLabel', 'Payload (JSON)')}</label>
          <textarea id="jw-p" value={payload}
            onChange={(e) => { payloadPristineRef.current = false; setPayload(e.target.value) }} rows={5} spellCheck={false}
            className="w-full rounded-lg border p-3 font-mono text-xs outline-none transition focus:ring-2" style={taVars} />
        </div>
      </div>
      <CalculatorField id="jw-secret" type="text" label={L('secretLabel', 'Signing secret (leave empty for unsigned preview)')} value={secret} onChange={setSecret} placeholder="your-256-bit-secret" />

      {shownError && (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">⚠️ {shownError}</p>
      )}
      {token && (
        <div role="status" aria-live="polite">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('tokenLabel', 'Signed token')}</span>
            <CopyButton value={token} />
          </div>
          <pre data-code-output className="max-h-72 overflow-x-auto overflow-y-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap break-all" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{token}</pre>
        </div>
      )}
      <ResultActions summary={token} filename="token.jwt" downloadContent={token} mime="text/plain;charset=utf-8;" copyLabel={L('copyToken', 'Copy Token')} />
      <CalculatorNote>{L('note', '🔑 Test-only tool: HS* secrets live client-side here, never ship them in front-end code. For RS256/ES256 use a server-side library — asymmetric signing needs the private key kept private.')}</CalculatorNote>
    </div>
  )
}
