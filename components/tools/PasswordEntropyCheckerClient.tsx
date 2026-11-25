'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { fmtNum } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { randInt } from './batch14FunTools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { PasswordEntropyCheckerL10n } from '@/lib/i18n/tools-l10n/password-entropy-checker'

const tui = makeRegistryTui({ 'password-entropy-checker': PasswordEntropyCheckerL10n })

// ── 密码熵检查 ──
/** 词典起始词(原样匹配或 leet 还原后匹配) */
const DICT_START = /^(?:password|passwort|contrasena|motdepasse)/i

/** Leet 还原(@→a、4→a、0→o、1→l、3→e、$→s、5→s、7→t):
 *  真实破解器试 "password" 的同时也先试 "P@ssw0rd",FAQ 明言 leet 替换会被识别 —— 在此落地 */
function deLeet(s: string): string {
  return s.toLowerCase().replace(/[@4]/g, 'a').replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/[$5]/g, 's').replace(/7/g, 't')
}

/** 常见弱口令模式:标签走 tui 三语(key, 英文 fallback),不再渲染硬编码英文 */
const COMMON_PATTERNS: [RegExp, string, string][] = [
  [/(?:123|abc|qwe|asd)/i, 'penKeyboardSeq', 'keyboard sequence'],
  [/^(.{0,3})\1+\1+$/i, 'penRepeatRun', 'single repeated character run'],
]

/**
 * 128-bit 强密码生成:字符池大小 × 长度按 log2 精确反推(长度 = ceil(128 / log2(pool))),
 * 保证熵 ≥ 128 位;每个字符用文件内现成的 crypto randInt(拒绝采样)抽取。
 * 仅在用户点击「生成」时调用 —— 无渲染期随机,SSR/水合确定性不受影响。
 */
const GEN_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*-_=+?'

const GEN_LENGTH = Math.ceil(128 / Math.log2(GEN_POOL.length))

function generateStrongPassword(): string {
  let out = ''
  for (let i = 0; i < GEN_LENGTH; i++) out += GEN_POOL[randInt(GEN_POOL.length)]
  return out
}

export function PasswordEntropyCheckerClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('password-entropy-checker', locale, key, fb)
  const [pw, setPw] = useState('')
  // 弱密码救济:点击生成后才渲染(用户触发的随机,不参与 SSR 首帧)
  const [strongPw, setStrongPw] = useState('')

  const stats = useMemo(() => {
    if (!pw) return null
    let pool = 0
    if (/[a-z]/.test(pw)) pool += 26
    if (/[A-Z]/.test(pw)) pool += 26
    if (/\d/.test(pw)) pool += 10
    if (/[^a-zA-Z0-9]/.test(pw)) pool += 33
    let bits = pw.length * Math.log2(pool || 1)
    const penalties: string[] = []
    // 重复字符占比惩罚
    const uniqRatio = new Set(pw).size / pw.length
    if (uniqRatio < 0.6) { bits *= uniqRatio / 0.6 * 0.8; penalties.push(L('penRepeat', 'many repeated characters')) }
    // 词典起始词:原文或 leet 还原后命中都算("P@ssw0rd!" 与 "password123" 同罪)
    if (DICT_START.test(pw) || DICT_START.test(deLeet(pw))) { bits *= 0.5; penalties.push(L('penDictStart', 'starts with "password"')) }
    for (const [re, key, fb] of COMMON_PATTERNS) {
      if (re.test(pw)) { bits *= 0.5; penalties.push(L(key, fb)) }
    }
    // 熵→破解时间:离线攻击 1e11 guesses/s
    const seconds = Math.pow(2, bits) / 1e11 / 2
    const crackTime =
      seconds < 1 ? L('instant', 'instantly') :
      seconds < 3600 ? L('minutes', '< 1 hour') :
      seconds < 86400 * 365 ? `${fmtNum(seconds / 86400, 0)} ${L('days', 'days')}` :
      seconds < 86400 * 365 * 1e6 ? `${fmtNum(seconds / 86400 / 365, 0)} ${L('years', 'years')}` :
      seconds < 86400 * 365 * 1e12 ? `${fmtNum(seconds / 86400 / 365 / 1e6, 0)} ${L('millionYears', 'million years')}` :
      L('heatDeath', 'beyond cosmic timescales')
    return { bits: Math.round(bits), pool, crackTime, penalties }
    // penalties 走本地化:locale 切换时重算(否则旧语言标签残留)
  }, [pw, locale])

  return (
    <div className="space-y-5">
      <CalculatorField id="pe-pw" type="text" label={L('pwLabel', 'Password to analyze (never leaves this page)')} value={pw} onChange={setPw} placeholder="correct horse battery staple" />

      {stats && (
        <div role="status" aria-live="polite" className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ResultCard label={L('entropyBits', 'Entropy')} highlight value={`${stats.bits} bits`} />
            <ResultCard label={L('crackEstimate', 'Offline crack estimate')} value={stats.crackTime} sublabel={L('crackAssume', 'at 100 billion guesses/sec')} />
          </div>
          {stats.penalties.length > 0 && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
              ⚠️ {L('penalties', 'Penalties applied: {list}').replace('{list}', stats.penalties.join(', '))}
            </p>
          )}
          {/* 弱密码救济闭环:< 60 bits 或命中弱口令规则 → 一键生成 128-bit 强密码,
              可复制、可重新生成、可回填到上方分析框验证 */}
          {(stats.bits < 60 || stats.penalties.length > 0) && (
            <div className="rounded-lg border border-brand-200 bg-brand-50/70 p-3 dark:border-blue-800/60 dark:bg-blue-950/30">
              <button type="button" onClick={() => setStrongPw(generateStrongPassword())}
                className="btn btn-primary px-4 py-2 text-sm font-semibold">
                ⚡ {L('genStrong', 'Generate 128-bit Strong Password Now')}
              </button>
              {strongPw && (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <code className="flex-1 overflow-x-auto rounded-md border px-3 py-2 font-mono text-sm whitespace-nowrap"
                      style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}>
                      {strongPw}
                    </code>
                    <CopyButton value={strongPw} />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <button type="button" onClick={() => setStrongPw(generateStrongPassword())}
                      className="font-medium text-brand-600 hover:underline dark:text-blue-400">
                      ↻ {L('regenStrong', 'Regenerate')}
                    </button>
                    <button type="button" onClick={() => setPw(strongPw)}
                      className="font-medium text-brand-600 hover:underline dark:text-blue-400">
                      ↑ {L('analyzeIt', 'Analyze it')}
                    </button>
                    <span style={{ color: 'rgb(var(--text-subtle))' }}>
                      {L('genStrongHint', '{n} chars · crypto-random · ≥128 bits of entropy').replace('{n}', String(GEN_LENGTH))}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
          {stats.bits >= 75 && (
            <p className="rounded-lg border-2 border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800/60 dark:bg-green-950/30 dark:text-green-300">
              ✓ {L('strongVerdict', 'Strong: above the 75-bit threshold security teams recommend for high-value accounts.')}
            </p>
          )}
        </div>
      )}
      <CalculatorNote>{L('note', '🔐 Baseline = length × log2(charset pool): "correct horse battery staple" beats "P@ssw0rd!" because length dominates. Penalties model real crackers, which try dictionary words and patterns long before exhausting the space. Analysis is 100% offline.')}</CalculatorNote>
    </div>
  )
}
