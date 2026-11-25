'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { UnicodeCharacterLookupL10n } from '@/lib/i18n/tools-l10n/unicode-character-lookup'

const tui = makeRegistryTui({ 'unicode-character-lookup': UnicodeCharacterLookupL10n })

// ── Unicode 字符查询 ──
interface UniChar { ch: string; name: string; block: string }

function buildUnicodeSet(): UniChar[] {
  const list: UniChar[] = []
  const push = (cp: number, name: string, block: string) => list.push({ ch: String.fromCodePoint(cp), name, block })
  // Arrows (U+2190–21D2 subset)
  ;[['←', 'leftwards arrow'], ['↑', 'upwards arrow'], ['→', 'rightwards arrow'], ['↓', 'downwards arrow'], ['↔', 'left right arrow'], ['↕', 'up down arrow'], ['⇐', 'leftwards double arrow'], ['⇒', 'rightwards double arrow'], ['⇔', 'left right double arrow']].forEach(([ch, n]) => list.push({ ch, name: n, block: 'Arrows' }))
  // Math & logic
  ;[['±', 'plus-minus sign'], ['×', 'multiplication sign'], ['÷', 'division sign'], ['≈', 'almost equal to'], ['≠', 'not equal to'], ['≤', 'less-than or equal to'], ['≥', 'greater-than or equal to'], ['√', 'square root'], ['∞', 'infinity'], ['∑', 'n-ary summation'], ['∏', 'n-ary product'], ['∫', 'integral'], ['∂', 'partial differential'], ['∆', 'increment'], ['∈', 'element of'], ['∉', 'not an element of'], ['⊂', 'subset of'], ['∪', 'union'], ['∩', 'intersection'], ['∅', 'empty set'], ['¬', 'not sign'], ['∧', 'logical and'], ['∨', 'logical or'], ['∴', 'therefore'], ['≡', 'identical to'], ['∝', 'proportional to'], ['°', 'degree sign'], ['µ', 'micro sign'], ['π', 'greek small letter pi'], ['Ω', 'greek capital letter omega'], ['α', 'alpha'], ['β', 'beta'], ['γ', 'gamma'], ['θ', 'theta'], ['λ', 'lambda'], ['σ', 'sigma'], ['φ', 'phi']].forEach(([ch, n]) => list.push({ ch, name: n, block: 'Math & Greek' }))
  // Typography & punctuation
  ;[['—', 'em dash'], ['–', 'en dash'], ['‘', 'left single quotation'], ['’', 'right single quotation'], ['“', 'left double quotation'], ['”', 'right double quotation'], ['…', 'horizontal ellipsis'], ['·', 'middle dot'], ['•', 'bullet'], ['§', 'section sign'], ['¶', 'pilcrow'], ['†', 'dagger'], ['‡', 'double dagger'], ['©', 'copyright'], ['®', 'registered sign'], ['™', 'trade mark'], ['€', 'euro sign'], ['£', 'pound sign'], ['¥', 'yen sign'], ['¢', 'cent sign'], ['₹', 'indian rupee'], ['₿', 'bitcoin sign'], ['№', 'numero sign'], ['‰', 'per mille'], ['′', 'prime'], ['″', 'double prime']].forEach(([ch, n]) => list.push({ ch, name: n, block: 'Typography & Currency' }))
  // Symbols & checks
  ;[['✓', 'check mark'], ['✔', 'heavy check mark'], ['✗', 'ballot x'], ['★', 'black star'], ['☆', 'white star'], ['♥', 'black heart suit'], ['♦', 'black diamond suit'], ['♣', 'black club suit'], ['♠', 'black spade suit'], ['☀', 'black sun with rays'], ['☁', 'cloud'], ['☂', 'umbrella'], ['⚙', 'gear'], ['⚡', 'high voltage'], ['☎', 'telephone'], ['✉', 'envelope'], ['⌘', 'place of interest (command)'], ['⌥', 'option key'], ['⇧', 'shift symbol'], ['⏎', 'return symbol'], ['⌫', 'erase to the left'], ['♪', 'eighth note'], ['♫', 'beamed notes'], ['☯', 'yin yang'], ['☠', 'skull and crossbones'], ['♻', 'recycling symbol'], ['⚖', 'balance scale'], ['Ⓐ', 'circled latin capital A']].forEach(([ch, n]) => list.push({ ch, name: n, block: 'Symbols' }))
  // Box drawing
  ;[['─', 'box drawings light horizontal'], ['│', 'box drawings light vertical'], ['┌', 'light down and right'], ['┐', 'light down and left'], ['└', 'light up and right'], ['┘', 'light up and left'], ['├', 'light vertical and right'], ['┤', 'light vertical and left'], ['┬', 'light down and horizontal'], ['┴', 'light up and horizontal'], ['┼', 'light vertical and horizontal'], ['═', 'double horizontal'], ['║', 'double vertical']].forEach(([ch, n]) => list.push({ ch, name: n, block: 'Box Drawing' }))
  return list
}

const UNICODE_SET = buildUnicodeSet()

export function UnicodeLookupClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('unicode-character-lookup', locale, key, fb)
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()

  const results = useMemo(() => {
    if (!query) return UNICODE_SET.slice(0, 60)
    return UNICODE_SET.filter((u) =>
      u.name.includes(query) ||
      u.block.toLowerCase().includes(query) ||
      u.ch === q.trim())
  }, [query])

  const codePoint = (ch: string) => 'U+' + ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')

  return (
    <div className="space-y-5">
      <input
        type="search" value={q} onChange={(e) => setQ(e.target.value)}
        placeholder={L('searchPlaceholder', 'Search by name ("arrow", "star") or paste a character…')}
        aria-label={L('searchPlaceholder', 'Search unicode characters')}
        className="w-full rounded-lg border p-3 shadow-sm outline-none transition focus:ring-2"
        style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
      />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {results.map((u, i) => (
          <div key={`${u.ch}-${i}`} className="flex items-center gap-3 rounded-lg border p-3" style={{ borderColor: 'rgb(var(--border))' }}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xl dark:bg-slate-800" aria-hidden="true">{u.ch}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm capitalize" style={{ color: 'rgb(var(--text))' }}>{u.name}</span>
              <span className="font-mono text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>{codePoint(u.ch)}</span>
            </span>
            <CopyButton value={u.ch} />
          </div>
        ))}
        {results.length === 0 && (
          <div
            className="rounded-lg border-2 border-dashed p-6 text-center text-sm sm:col-span-2 lg:col-span-3"
            style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-subtle))' }}
          >
            {L('noMatch', 'No matches — try "arrow", "star", "quote"…')}
          </div>
        )}
      </div>
      <CalculatorNote>{L('note', '🔤 Curated set covering the characters people actually search for. Paste any character from it as the search term to identify its code point. Full Unicode has 150k+ characters — emoji pickers cover that space.')}</CalculatorNote>
    </div>
  )
}
