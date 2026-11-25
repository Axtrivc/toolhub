'use client'

import { useEffect, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { AesEncryptDecryptL10n } from '@/lib/i18n/tools-l10n/aes-encrypt-decrypt'

const tui = makeRegistryTui({ 'aes-encrypt-decrypt': AesEncryptDecryptL10n })

// ── AES-GCM 加解密 ──
const PBKDF2_ITERATIONS = 150_000

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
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

  // 防抖:text/password 每次击键都会触发 PBKDF2(150k 迭代)派生 + 全文加解密,
  // 打字期间反复派生纯烧 CPU 且大文本明显延迟。200ms 停顿后才真正计算
  // (regex-tester 同款惯例);mode 切换本身会清空文本,不额外处理。
  const [debouncedText, setDebouncedText] = useState(text)
  const [debouncedPassword, setDebouncedPassword] = useState(password)
  useEffect(() => {
    const id = setTimeout(() => setDebouncedText(text), 200)
    return () => clearTimeout(id)
  }, [text])
  useEffect(() => {
    const id = setTimeout(() => setDebouncedPassword(password), 200)
    return () => clearTimeout(id)
  }, [password])

  useEffect(() => {
    // 输入仍在防抖窗口内(含 mode 切换清空的瞬间):跳过,避免拿旧值做无用计算/闪报错
    if (text !== debouncedText || password !== debouncedPassword) return
    let cancelled = false
    void (async () => {
      if (!debouncedText || !debouncedPassword) { setOutput(''); setError(''); return }
      if (!crypto?.subtle) { setError(L('insecure', 'WebCrypto requires HTTPS or localhost')); return }
      try {
        const enc = new TextEncoder()
        if (mode === 'encrypt') {
          const salt = crypto.getRandomValues(new Uint8Array(16) as Uint8Array<ArrayBuffer>)
          const iv = crypto.getRandomValues(new Uint8Array(12) as Uint8Array<ArrayBuffer>)
          const key = await deriveKey(debouncedPassword, salt)
          const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(debouncedText))
          // 输出格式:salt:iv:ciphertext(均 base64),自包含可移植
          const portable = `AES-v1:${b64(salt)}:${b64(iv)}:${b64(new Uint8Array(ct))}`
          if (!cancelled) { setOutput(portable); setError('') }
        } else {
          const parts = debouncedText.trim().split(':')
          if (parts.length !== 4 || parts[0] !== 'AES-v1') throw new Error(L('badFormat', 'Not an AES-v1 payload (expected salt:iv:ciphertext)'))
          const key = await deriveKey(debouncedPassword, unb64(parts[1]))
          const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(parts[2]) }, key, unb64(parts[3]))
          if (!cancelled) { setOutput(new TextDecoder().decode(pt)); setError('') }
        }
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).name === 'OperationError' ? L('wrongPassword', 'Wrong password or corrupted data (GCM tag failed)') : (e as Error).message)
          setOutput('')
        }
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedText, debouncedPassword, text, password, mode])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {([['encrypt', L('mEncrypt', 'Encrypt')], ['decrypt', L('mDecrypt', 'Decrypt')]] as const).map(([m, label]) => (
          <button key={m} type="button" onClick={() => { setMode(m); setText(''); setOutput('') }} aria-pressed={mode === m}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              mode === m ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''
            }`}
            style={mode === m ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-4 rounded-lg p-4" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorField id="ae-text" type="text" label={mode === 'encrypt' ? L('plainLabel', 'Text to encrypt') : L('payloadLabel', 'Encrypted payload (AES-v1:…)')} value={text} onChange={setText} placeholder={mode === 'encrypt' ? L('plainPlaceholder', 'secret message') : 'AES-v1:…:…:…'} />
        {/* 密码字段:CalculatorField 已支持 type=password(掩码 + new-password
            防 WebView 凭据自动填充 + spellCheck 关闭),替换此前手写的掩码输入 */}
        <CalculatorField id="ae-pass" type="password" label={L('passLabel', 'Password')} value={password} onChange={setPassword} placeholder={L('passPlaceholder', 'strong passphrase')} />
      </div>

      {error && (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">⚠️ {error}</p>
      )}
      {output && (
        <div role="status" aria-live="polite">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{mode === 'encrypt' ? L('cipherOut', 'Encrypted (portable base64)') : L('plainOut', 'Decrypted text')}</span>
            <CopyButton value={output} />
          </div>
          <pre data-code-output className="max-h-72 overflow-y-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap break-all" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{output}</pre>
        </div>
      )}
      <CalculatorNote>{L('note', '🔐 AES-256-GCM with PBKDF2-SHA256 (150k iterations) and a random 16-byte salt per encryption — output is self-contained (salt:iv:ciphertext), decryptable here or in any WebCrypto-compatible runtime. GCM authentication means wrong passwords fail loudly instead of yielding garbage.')}</CalculatorNote>
    </div>
  )
}
