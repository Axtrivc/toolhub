'use client'

import { useCallback, useEffect, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { randInt } from './batch34Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { UsernameGeneratorL10n } from '@/lib/i18n/tools-l10n/username-generator'

const tui = makeRegistryTui({ 'username-generator': UsernameGeneratorL10n })

// ══════════════════════ 🎮 Username Generator ══════════════════════

type UsernameStyle = 'gamer' | 'retro' | 'minimal' | 'underscore'

const U_STYLES: { value: UsernameStyle; key: string; fb: string }[] = [
  { value: 'gamer', key: 'styleGamer', fb: '🎮 Gamer' },
  { value: 'retro', key: 'styleRetro', fb: '👾 Retro' },
  { value: 'minimal', key: 'styleMinimal', fb: '⬜ Minimal' },
  { value: 'underscore', key: 'styleUnderscore', fb: 'underscore_style' },
]

const U_ADJ = ['swift', 'iron', 'shadow', 'neon', 'cyber', 'storm', 'frost', 'solar', 'hyper', 'quantum', 'pixel', 'turbo', 'blaze', 'static', 'phantom', 'crimson']

const U_NOUN = ['fox', 'wolf', 'hawk', 'byte', 'blade', 'rider', 'viper', 'nova', 'drift', 'ghost', 'spark', 'falcon', 'ranger', 'ninja', 'titan', 'otter']

/** leet 替换(a→4 e→3 i→1 o→0 s→5 t→7)—— 只用于 gamer 风格 */
function leet(s: string): string {
  return s.replace(/a/gi, '4').replace(/e/gi, '3').replace(/i/gi, '1').replace(/o/gi, '0').replace(/s/gi, '5').replace(/t/gi, '7')
}

function buildUsername(style: UsernameStyle, keyword: string): string {
  const kw = keyword.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  const adj = U_ADJ[randInt(U_ADJ.length)]
  const noun = U_NOUN[randInt(U_NOUN.length)]
  const num = String(randInt(90) + 10) // 两位数
  const num3 = String(randInt(900) + 100) // 三位数
  const year = String(1980 + randInt(20)) // 1980-1999
  const core = kw || adj
  const variants: string[] = []
  switch (style) {
    case 'gamer':
      variants.push(`xX${core}Xx`, `${core}${num3}`, `${adj}${core}${num}`, leet(core))
      break
    case 'retro':
      variants.push(`${core}${year.slice(2)}`, `${core}_${noun}`, `${noun}${year.slice(2)}`, `the_${core}`)
      break
    case 'minimal':
      variants.push(core, `${core}${num[0]}`, `${adj}${noun}`, `${noun}${core}`)
      break
    case 'underscore':
      variants.push(`${adj}_${noun}`, `${core}_${noun}`, `${adj}_${core}`, `${core}_${noun}_${num}`)
      break
  }
  return variants[randInt(variants.length)]
}

export function UsernameGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('username-generator', locale, key, fb)
  const sample = getCalculatorSample('username-generator')

  const [keyword, setKeyword] = useState(sample?.keyword ?? '')
  const [style, setStyle] = useState<UsernameStyle>((sample?.style as UsernameStyle) ?? 'gamer')
  const [maxLen, setMaxLen] = useState(sample?.maxLen ?? '20')
  const [names, setNames] = useState<string[]>([])
  // 挂载标记:SSR/水合首帧 names 恒空,不能先闪"没有合适候选"的警告
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const generate = useCallback(() => {
    const limit = Math.min(Math.max(Math.round(Number(maxLen) || 24), 6), 30)
    const out: string[] = []
    const seen = new Set<string>()
    // 最多尝试 60 次:长度过滤 + 去重后凑满 6 个候选
    for (let i = 0; i < 60 && out.length < 6; i++) {
      const u = buildUsername(style, keyword)
      if (u.length > limit || seen.has(u)) continue
      seen.add(u)
      out.push(u)
    }
    setNames(out)
  }, [style, keyword, maxLen])

  // 挂载后首次生成:随机只在客户端发生(SSR 首帧恒空列表,水合一致)
  useEffect(() => {
    generate()
  }, [generate])

  const limit = Math.min(Math.max(Math.round(Number(maxLen) || 24), 6), 30)

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <CalculatorField id="ug-keyword" type="text" label={L('keywordLabel', 'Keyword or name (optional)')} value={keyword}
            onChange={setKeyword} placeholder={L('keywordPlaceholder', 'e.g. nova, your name, your clan tag')} />
        </div>
        <div>
          <CalculatorField id="ug-maxlen" label={L('maxLenLabel', 'Max length')} value={maxLen} onChange={setMaxLen} placeholder="20" suffix="chars" />
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('styleLabel', 'Style')}</span>
        <div className="flex flex-wrap gap-2">
          {U_STYLES.map((s) => (
            <button key={s.value} type="button" onClick={() => setStyle(s.value)} aria-pressed={style === s.value}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                style === s.value ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''
              }`}
              style={style === s.value ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
              {L(s.key, s.fb)}
            </button>
          ))}
        </div>
      </div>

      <button type="button" onClick={generate} className="btn btn-primary w-full py-3">🎲 {L('generate', 'Generate usernames')}</button>

      {names.length > 0 && (
        <div role="status" aria-live="polite" className="space-y-2">
          {names.map((n) => (
            <div key={n} className="flex items-center gap-3 rounded-lg border p-3" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-card))' }}>
              <code className="flex-1 truncate font-mono text-sm" style={{ color: 'rgb(var(--text))' }}>{n}</code>
              <span className="shrink-0 text-xs tabular-nums" style={{ color: 'rgb(var(--text-subtle))' }}>{n.length}/{limit}</span>
              <CopyButton value={n} />
            </div>
          ))}
        </div>
      )}
      {mounted && names.length === 0 && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
          ⚠️ {L('noneFit', 'No candidate fits that max length — raise the limit or shorten the keyword.')}
        </p>
      )}
      <CalculatorNote>{L('note', '👤 Gamer tags bring leet digits and xX decoration, retro picks an 80s/90s year suffix, minimal strips to clean lowercase, underscore joins two words with the classic _. These are for handles, not passwords — use the password generator for anything that gates an account.')}</CalculatorNote>
    </div>
  )
}
