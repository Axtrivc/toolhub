'use client'

import { useState, useMemo } from 'react'
import { ResultCard, CalculatorNote } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { StrengthMeter } from '@/components/motion/StrengthMeter'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { passwordStrengthCheckerL10n } from '@/lib/i18n/tools-l10n/password-strength-checker'
import { CopyButton } from '@/components/CopyButton'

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

function deLeetPw(s: string): string {
  return s.toLowerCase().replace(/[@4]/g, 'a').replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/[$5]/g, 's').replace(/7/g, 't')
}

function formatCrackTimeSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 1) return seconds < 0.01 ? 'instantly' : `${seconds.toFixed(2)} seconds`
  if (seconds < 60) return `${Math.round(seconds)} seconds`
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`
  if (seconds < 86400) return `${Number((seconds / 3600).toFixed(1))} hours`
  if (seconds < 86400 * 30.44) return `${Math.round(seconds / 86400)} days`
  if (seconds < 86400 * 365) return `${Math.round(seconds / 86400 / 30.44)} months`
  const years = seconds / (86400 * 365)
  if (years < 1e3) return `${years < 10 ? years.toFixed(1) : Math.round(years)} years`
  if (years < 1e6) return `${Number((years / 1e3).toFixed(1))} thousand years`
  if (years < 1e9) return `${Number((years / 1e6).toFixed(1))} million years`
  if (years < 1e12) return `${Number((years / 1e9).toFixed(1))} billion years`
  if (years < 1e15) return `${Number((years / 1e12).toFixed(1))} trillion years`
  return 'longer than 1 quadrillion years'
}


// ── 2. 密码强度检测器(独立)──
function CheckGlyph({ ok }: { ok: boolean }) {
  return ok ? (
    <svg viewBox="0 0 24 24" className="mr-1.5 inline h-4 w-4 align-text-bottom" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="mr-1.5 inline h-4 w-4 align-text-bottom" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

const STRONG_GEN_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*-_=+?'

const STRONG_GEN_LENGTH = Math.ceil(128 / Math.log2(STRONG_GEN_POOL.length))

function makeStrongPassword(): string {
  let out = ''
  for (let i = 0; i < STRONG_GEN_LENGTH; i++) out += STRONG_GEN_POOL[secureRandomInt(0, STRONG_GEN_POOL.length)]
  return out
}


const tui = makeRegistryTui({ 'password-strength-checker': passwordStrengthCheckerL10n })

export function PasswordStrengthCheckerClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('password-strength-checker', locale, key, fb)
  const strengthKeys = ['strengthEmpty', 'strengthVeryWeak', 'strengthWeak', 'strengthStrong', 'strengthVeryStrong']
  const [pw, setPw] = useState('')
  const [strongPw, setStrongPw] = useState('')
  const analysis = useMemo(() => analyzePassword(pw), [pw])
  return (
    <div className="space-y-6" data-unified-entropy="pool33">
      <div>
        <label htmlFor="pw-check-input" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">{L('enterPasswordLabel', 'Enter a password to test')}</label>
        <input
          id="pw-check-input"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder={L('passwordPlaceholder', 'Type your password...')}
          className="w-full rounded-lg border border-slate-300 p-3 font-mono outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-600 dark:bg-slate-800/50 dark:text-slate-100"
        />
      </div>
      {pw && (
        <div className="space-y-4" role="status" aria-live="polite">
          <StrengthMeter score={analysis.score} toneClass={analysis.color} className="h-3" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ResultCard label={L('strength', 'Strength')} value={L(strengthKeys[analysis.score], analysis.label)} highlight />
            <ResultCard label={L('length', 'Length')} value={String(pw.length)} />
            <ResultCard
              label={L('entropy', 'Entropy')}
              value={`${analysis.entropy} ${L('bits', 'bits')}`}
              sublabel={`Pool ${analysis.pool} chars · raw pool ${analysis.rawBits} bits before penalties`}
            />
            <ResultCard
              label={L('crackEstimate', 'Offline crack estimate')}
              value={analysis.crackTime}
              sublabel={L('crackAssume', 'at 100 billion guesses/sec')}
            />
          </div>
          {analysis.penalties.length > 0 && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
              ⚠️ Penalties applied: {analysis.penalties.join('; ')}
            </p>
          )}
          {(analysis.isCommon || analysis.hasSequence) && (
            <div className="space-y-1 rounded-lg border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
              {analysis.isCommon && (
                <p>⚠️ {L('commonPasswordWarning', 'This is one of the most commonly used passwords — it can be cracked almost instantly.')}</p>
              )}
              {analysis.hasSequence && (
                <p>⚠️ {L('sequenceWarning', 'Repeated or sequential characters (like aaa or abc123) are easy to guess.')}</p>
              )}
            </div>
          )}

          {(analysis.entropy < 60 || analysis.isCommon || analysis.penalties.length > 0) && (
            <div className="rounded-lg border border-brand-200 bg-brand-50/70 p-4 dark:border-blue-800/60 dark:bg-blue-950/30">
              <button type="button" onClick={() => setStrongPw(makeStrongPassword())} className="btn btn-primary px-4 py-2 text-sm font-semibold">
                Generate 128-bit Strong Password Now
              </button>
              {strongPw && (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <code className="flex-1 overflow-x-auto rounded-md border px-3 py-2 font-mono text-sm whitespace-nowrap" style={{ borderColor: 'rgb(var(--border))', color: 'rgb(var(--text))' }}>
                      {strongPw}
                    </code>
                    <CopyButton value={strongPw} />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <button type="button" onClick={() => setStrongPw(makeStrongPassword())} className="font-medium text-brand-600 hover:underline dark:text-blue-400">Regenerate</button>
                    <button type="button" onClick={() => setPw(strongPw)} className="font-medium text-brand-600 hover:underline dark:text-blue-400">↑ Analyze it</button>
                    <span style={{ color: 'rgb(var(--text-faint))' }}>{strongPw.length} chars · crypto-random · ≥128 bits</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
            <h2 className="mb-2 text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{L('checklist', 'Checklist')}</h2>
            <ul className="space-y-1 text-sm">
              <li className={analysis.hasUpper ? 'text-green-600 dark:text-green-400' : 'text-slate-400 dark:text-slate-600'}><CheckGlyph ok={analysis.hasUpper} />{L('uppercaseLetters', 'Uppercase letters')}</li>
              <li className={analysis.hasLower ? 'text-green-600 dark:text-green-400' : 'text-slate-400 dark:text-slate-600'}><CheckGlyph ok={analysis.hasLower} />{L('lowercaseLetters', 'Lowercase letters')}</li>
              <li className={analysis.hasNum ? 'text-green-600 dark:text-green-400' : 'text-slate-400 dark:text-slate-600'}><CheckGlyph ok={analysis.hasNum} />{L('numbers', 'Numbers')}</li>
              <li className={analysis.hasSym ? 'text-green-600 dark:text-green-400' : 'text-slate-400 dark:text-slate-600'}><CheckGlyph ok={analysis.hasSym} />{L('symbols', 'Symbols')}</li>
              <li className={pw.length >= 12 ? 'text-green-600 dark:text-green-400' : 'text-slate-400 dark:text-slate-600'}><CheckGlyph ok={pw.length >= 12} />{L('atLeast12Chars', 'At least 12 characters')}</li>
            </ul>
          </div>
        </div>
      )}
      <CalculatorNote>{L('localPrivacyNote', '🔒 Tested locally in your browser. Your password is never sent anywhere.')}</CalculatorNote>
    </div>
  )
}

/** top-100 常见弱口令(小写;命中即直接判 Very weak——熵值再高也不可信) */
const COMMON_PASSWORDS = new Set([
  '123456', 'password', '123456789', '12345678', 'qwerty', '1234567890', '12345', '1234', 'qwerty123', '111111',
  '1234567', '123123', 'abc123', 'iloveyou', '000000', 'dragon', 'sunshine', 'princess', 'letmein', '654321',
  'monkey', '27653', '1qaz2wsx', '123321', 'qwertyuiop', 'superman', 'asdfghjkl', '1q2w3e4r', 'trustno1', 'zaq12wsx',
  'welcome', 'admin', 'login', 'master', 'football', 'password1', 'password123', 'passw0rd', 'p@ssw0rd', 'passwd',
  'letmein123', 'welcome1', 'admin123', 'root', 'toor', 'guest', 'user', 'test', 'test123', 'demo',
  'baseball', 'soccer', 'hockey', 'starwars', 'pokemon', 'batman', 'shadow', 'michael', 'jennifer', 'jordan',
  'hunter', 'ashley', 'bailey', 'andrew', 'charlie', 'jordan23', 'freedom', 'whatever', 'computer', 'internet',
  'google', 'hello', 'hello123', 'secret', 'summer', 'winter', 'spring', 'love', 'love123', '121212',
  '666666', '888888', '159753', '112233', '123qwe', 'qwe123', 'abcd1234', '1q2w3e', 'qazwsx', 'zxcvbnm',
  'asdfgh', 'qwertz', '1234qwer', '696969', 'alexander', 'jessica', 'lovely', 'tigger', 'purple', 'angel',
])

/** 4 个及以上连续递增/递减字符(abcd、1234、4321) */
function hasSequentialRun(pw: string): boolean {
  let run = 1
  for (let i = 1; i < pw.length; i++) {
    const d = pw.charCodeAt(i) - pw.charCodeAt(i - 1)
    if (d === 1 || d === -1) {
      run++
      if (run >= 4) return true
    } else {
      run = 1
    }
  }
  return false
}

/** 3 个及以上相同字符连续重复(aaa、111) */
function hasRepeatedRun(pw: string): boolean {
  return /(.)\1{2,}/.test(pw)
}

function analyzePassword(pw: string) {
  const hasUpper = /[A-Z]/.test(pw)
  const hasLower = /[a-z]/.test(pw)
  const hasNum = /[0-9]/.test(pw)
  const hasSym = /[^A-Za-z0-9]/.test(pw)
  let pool = 0
  if (hasLower) pool += 26
  if (hasUpper) pool += 26
  if (hasNum) pool += 10
  if (hasSym) pool += 33

  const rawPoolBits = pool > 0 ? pw.length * Math.log2(pool) : 0
  const isCommon = pw.length > 0 && COMMON_PASSWORDS.has(pw.toLowerCase())
  const hasSequence = pw.length > 0 && (hasSequentialRun(pw) || hasRepeatedRun(pw))
  const uniqRatio = pw.length > 0 ? new Set(pw).size / pw.length : 1
  const dictStart =
    /^(?:password|passwort|contrasena|motdepasse)/i.test(pw) ||
    /^(?:password|passwort|contrasena|motdepasse)/i.test(deLeetPw(pw))

  const penalties: string[] = []
  let factor = 1
  if (isCommon) { factor *= 0.15; penalties.push('top-100 common password') }
  if (hasSequence) { factor *= 0.5; penalties.push('sequential or repeated character run (like abc or aaa)') }
  if (uniqRatio < 0.6 && pw.length >= 4) {
    const f = Math.max(0.25, uniqRatio / 0.6)
    factor *= f
    penalties.push('many repeated characters')
  }
  if (dictStart) { factor *= 0.5; penalties.push('dictionary word start (like "password")') }

  // 唯一权威熵值:强度评分、Entropy 卡、破解时间都从这同一个整数推导,页面内绝不互相矛盾
  const entropy = pw.length > 0 && pool > 0 ? Math.max(1, Math.round(rawPoolBits * factor)) : 0

  let score: 0 | 1 | 2 | 3 | 4 = 0
  if (pw.length > 0) {
    if (entropy >= 80) score = 4
    else if (entropy >= 60) score = 3
    else if (entropy >= 40) score = 2
    else score = 1
  }
  if (isCommon) score = 1
  else if (hasSequence && score > 1) score = Math.max(1, score - 1) as 0 | 1 | 2 | 3 | 4

  // 离线攻击 1e11 guesses/sec(100 billion/s),平均一半空间命中;cap 防溢出
  const crackSeconds = entropy > 0 ? Math.pow(2, Math.min(entropy, 1024)) / 1e11 / 2 : 0
  const crackTime = pw.length === 0 ? '—' : formatCrackTimeSeconds(crackSeconds)

  const labels = ['Empty', 'Very Weak', 'Weak', 'Strong', 'Very Strong']
  const colors = ['bg-slate-200', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-green-500']
  return {
    hasUpper, hasLower, hasNum, hasSym,
    pool, rawBits: Math.round(rawPoolBits), entropy, crackTime, crackSeconds, penalties,
    score, isCommon, hasSequence, label: labels[score], color: colors[score],
  }
}
