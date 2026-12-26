'use client'

import { useEffect, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { AesEncryptDecryptL10n } from '@/lib/i18n/tools-l10n/aes-encrypt-decrypt'

// ── AES-GCM 加解密 ──
// AES-v2 使用 PBKDF2-SHA256 600,000 次迭代(OWASP 推荐基线);
// 旧格式 AES-v1 保持 150,000 次迭代,解密端按版本前缀自动选择对应参数,向后兼容不丢旧数据。
const PBKDF2_ITER_V2 = 600_000

const PBKDF2_ITER_V1 = 150_000


const tui = makeRegistryTui({ 'aes-encrypt-decrypt': AesEncryptDecryptL10n })

// ── AES-GCM 加解密 ──
const PBKDF2_ITERATIONS = 150_000

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

function b64(bytes: Uint8Array): string {
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin)
}

function unb64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s)
  const buf = new ArrayBuffer(bin.length)
  const out = new Uint8Array(buf)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export function AesEncryptDecryptClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('aes-encrypt-decrypt', locale, key, fb)
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt')
  const [text, setText] = useState('')
  const [password, setPassword] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // 600k PBKDF2 迭代在浏览器需数十至数百毫秒:300ms 输入停顿后再派生,避免连续击键反复跑满 CPU
  const [debouncedText, setDebouncedText] = useState(text)
  const [debouncedPassword, setDebouncedPassword] = useState(password)
  useEffect(() => {
    const id = setTimeout(() => setDebouncedText(text), 300)
    return () => clearTimeout(id)
  }, [text])
  useEffect(() => {
    const id = setTimeout(() => setDebouncedPassword(password), 300)
    return () => clearTimeout(id)
  }, [password])

  useEffect(() => {
    if (text !== debouncedText || password !== debouncedPassword) return
    if (!debouncedText || !debouncedPassword) { setOutput(''); setError(''); setBusy(false); return }
    if (!crypto?.subtle) { setError(L('insecure', 'WebCrypto requires HTTPS or localhost')); setBusy(false); return }
    let cancelled = false
    setBusy(true)
    void (async () => {
      try {
        const enc = new TextEncoder()
        if (mode === 'encrypt') {
          const salt = crypto.getRandomValues(new Uint8Array(16) as Uint8Array<ArrayBuffer>)
          const iv = crypto.getRandomValues(new Uint8Array(12) as Uint8Array<ArrayBuffer>)
          const key = await deriveKey(debouncedPassword, salt, PBKDF2_ITER_V2)
          const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(debouncedText))
          // AES-v2 自包含格式:版本前缀 + salt:iv:ciphertext(base64)
          const portable = `AES-v2:${b64(salt)}:${b64(iv)}:${b64(new Uint8Array(ct))}`
          if (!cancelled) { setOutput(portable); setError('') }
        } else {
          const parts = debouncedText.trim().split(':')
          if (parts.length !== 4 || (parts[0] !== 'AES-v2' && parts[0] !== 'AES-v1')) {
            throw new Error(L('badFormat', 'Not an AES-v2 or AES-v1 payload (expected AES-v2:salt:iv:ciphertext)'))
          }
          const iter = parts[0] === 'AES-v2' ? PBKDF2_ITER_V2 : PBKDF2_ITER_V1
          const key = await deriveKey(debouncedPassword, unb64(parts[1]), iter)
          const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(parts[2]) }, key, unb64(parts[3]))
          if (!cancelled) { setOutput(new TextDecoder().decode(pt)); setError('') }
        }
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).name === 'OperationError' ? L('wrongPassword', 'Wrong password or corrupted data (GCM tag failed)') : (e as Error).message)
          setOutput('')
        }
      } finally {
        if (!cancelled) setBusy(false)
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedText, debouncedPassword, text, password, mode])

  const pendingDebounce = Boolean(text && password) && (text !== debouncedText || password !== debouncedPassword)
  const working = (busy || pendingDebounce) && Boolean(text && password)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {([['encrypt', L('mEncrypt', 'Encrypt')], ['decrypt', L('mDecrypt', 'Decrypt')]] as const).map(([m, label]) => (
          <button key={m} type="button" disabled={busy}
            onClick={() => { setMode(m); setText(''); setOutput(''); setError(''); setDebouncedText(''); setBusy(false) }}
            aria-pressed={mode === m}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition disabled:opacity-60 ${
              mode === m ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''
            }`}
            style={mode === m ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-4 rounded-lg p-4" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <div>
          <label htmlFor="ae-text" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {mode === 'encrypt' ? L('plainLabel', 'Text to encrypt') : L('payloadLabel', 'Encrypted payload (AES-v2:… / AES-v1:…)')}
          </label>
          <textarea
            id="ae-text"
            rows={5}
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={mode === 'encrypt' ? L('plainPlaceholder', 'secret message') : 'AES-v2:…:…:…  (AES-v1:…:…:… supported)'}
            className="w-full rounded-lg border p-3 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
          />
        </div>
        <CalculatorField id="ae-pass" type="password" label={L('passLabel', 'Password')} value={password} onChange={setPassword} placeholder={L('passPlaceholder', 'strong passphrase')} />
      </div>

      {working && (
        <div role="status" aria-live="polite" className="flex items-center gap-2.5 rounded-lg border p-3 text-sm font-medium" style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" aria-hidden="true" />
          <span>{mode === 'encrypt' ? 'Deriving key (PBKDF2 600,000 iterations) and encrypting…' : 'Deriving key (PBKDF2) and decrypting…'}</span>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">⚠️ {error}</p>
      )}
      {output && (
        <div role="status" aria-live="polite">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{mode === 'encrypt' ? L('cipherOut', 'Encrypted (AES-v2 base64)') : L('plainOut', 'Decrypted text')}</span>
            <CopyButton value={output} />
          </div>
          <textarea
            id="ae-output"
            readOnly
            rows={5}
            value={output}
            className="w-full max-h-72 overflow-y-auto rounded-lg border p-4 font-mono text-xs break-all outline-none"
            style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}
          />
        </div>
      )}
      <CalculatorNote>{L('note', '🔐 AES-256-GCM with PBKDF2-SHA256 (600,000 iterations, OWASP baseline) and a random 16-byte salt per encryption. New ciphertexts use the AES-v2:salt:iv:ciphertext prefix; legacy AES-v1 (150,000 iterations) payloads still decrypt automatically by version tag. GCM authentication means wrong passwords fail loudly instead of yielding garbage.')}</CalculatorNote>
    </div>
  )
}
