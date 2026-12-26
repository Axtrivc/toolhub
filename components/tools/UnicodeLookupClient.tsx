'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { UnicodeCharacterLookupL10n } from '@/lib/i18n/tools-l10n/unicode-character-lookup'
import { CalculatorField } from '@/components/calculator/CalculatorField'

const UNICODE_RANGES: Array<[number, number, string]> = [
  [0x0000, 0x007f, 'Basic Latin'], [0x0080, 0x00ff, 'Latin-1 Supplement'],
  [0x0100, 0x017f, 'Latin Extended-A'], [0x0180, 0x024f, 'Latin Extended-B'],
  [0x0370, 0x03ff, 'Greek and Coptic'], [0x0400, 0x04ff, 'Cyrillic'],
  [0x0590, 0x05ff, 'Hebrew'], [0x0600, 0x06ff, 'Arabic'],
  [0x0900, 0x097f, 'Devanagari'], [0x0e00, 0x0e7f, 'Thai'],
  [0x1e00, 0x1eff, 'Latin Extended Additional'], [0x2000, 0x206f, 'General Punctuation'],
  [0x20a0, 0x20cf, 'Currency Symbols'], [0x2100, 0x214f, 'Letterlike Symbols'],
  [0x2150, 0x218f, 'Number Forms'], [0x2190, 0x21ff, 'Arrows'],
  [0x2200, 0x22ff, 'Mathematical Operators'], [0x2300, 0x23ff, 'Miscellaneous Technical'],
  [0x2500, 0x257f, 'Box Drawing'], [0x2580, 0x259f, 'Block Elements'],
  [0x25a0, 0x25ff, 'Geometric Shapes'], [0x2600, 0x26ff, 'Miscellaneous Symbols'],
  [0x2700, 0x27bf, 'Dingbats'], [0x3000, 0x303f, 'CJK Symbols and Punctuation'],
  [0x3040, 0x309f, 'Hiragana'], [0x30a0, 0x30ff, 'Katakana'],
  [0x4e00, 0x9fff, 'CJK Unified Ideographs'], [0xac00, 0xd7af, 'Hangul Syllables'],
  [0x1f300, 0x1f5ff, 'Miscellaneous Symbols and Pictographs'], [0x1f600, 0x1f64f, 'Emoticons'],
  [0x1f680, 0x1f6ff, 'Transport and Map Symbols'], [0x1f900, 0x1f9ff, 'Supplemental Symbols and Pictographs'],
]

function unicodeBlockName(cp: number): string {
  const hit = UNICODE_RANGES.find(([lo, hi]) => cp >= lo && cp <= hi)
  return hit ? hit[2] : `Unicode range (U+${cp.toString(16).toUpperCase().padStart(4, '0')})`
}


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
  const rawQ = q.trim()

  // 任意单个字符(中文、重音字母、emoji、符号)优先经 codePointAt(0) 精确解析;
  // 同时支持 U+XXXX / 0xXXXX 码点直查。
  const direct = useMemo(() => {
    if (!rawQ) return null
    let ch: string
    let cp: number
    const hexMatch = rawQ.match(/^(?:u\+|0x)([0-9a-f]{1,6})$/i)
    if (hexMatch) {
      cp = Number.parseInt(hexMatch[1], 16)
      if (cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return null
      ch = String.fromCodePoint(cp)
    } else {
      ch = [...rawQ][0]
      cp = ch.codePointAt(0)!
    }
    const known = UNICODE_SET.find((u) => u.ch === ch)
    const block = known?.block ?? unicodeBlockName(cp)
    const name = known?.name ?? (block === 'CJK Unified Ideographs' ? 'CJK Unified Ideograph' : `${block} character`)
    const utf8 = Array.from(new TextEncoder().encode(ch)).map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')
    const u16Units: string[] = []
    for (let i = 0; i < ch.length; i++) u16Units.push('0x' + ch.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0'))
    return {
      ch,
      cpHex: 'U+' + cp.toString(16).toUpperCase().padStart(4, '0'),
      cpDec: String(cp),
      utf8,
      utf16: u16Units.join(' '),
      block,
      name,
    }
  }, [rawQ])

  const results = useMemo(() => {
    if (!query) return UNICODE_SET.slice(0, 60)
    return UNICODE_SET.filter((u) =>
      (u.name.includes(query) || u.block.toLowerCase().includes(query)) &&
      (!direct || u.ch !== direct.ch))
  }, [query, rawQ, direct])

  const codePoint = (ch: string) => 'U+' + ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')

  return (
    <div className="space-y-5">
      <input
        type="search" value={q} onChange={(e) => setQ(e.target.value)}
        placeholder={L('searchPlaceholder', 'Search by name ("arrow", "star") or paste any character (e.g. 中)…')}
        aria-label={L('searchPlaceholder', 'Search unicode characters')}
        className="w-full rounded-lg border p-3 shadow-sm outline-none transition focus:ring-2"
        style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
      />

      {direct && (
        <div className="rounded-xl border p-4" data-direct-char={direct.ch} style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-subtle))' }}>
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-4xl dark:bg-slate-800" aria-hidden="true">{direct.ch}</span>
            <div className="min-w-0 flex-1">
              <div className="text-base font-semibold" style={{ color: 'rgb(var(--text))' }}>{direct.name}</div>
              <div className="text-xs" style={{ color: 'rgb(var(--text-muted))' }}>{direct.block}</div>
            </div>
            <CopyButton value={direct.ch} />
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Code point (codePointAt)', direct.cpHex],
              ['Decimal', direct.cpDec],
              ['UTF-8 bytes (hex)', direct.utf8],
              ['UTF-16 code units', direct.utf16],
            ].map(([k, v]) => (
              <div key={k} className="rounded-md border p-2.5" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-card))' }}>
                <dt className="font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{k}</dt>
                <dd className="mt-1 font-mono text-sm font-semibold" style={{ color: 'rgb(var(--text))' }}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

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
        {!direct && results.length === 0 && (
          <div
            className="rounded-lg border-2 border-dashed p-6 text-center text-sm sm:col-span-2 lg:col-span-3"
            style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-subtle))' }}
          >
            {L('noMatch', 'No symbol-name matches — paste the character itself (e.g. 中, é, 🎉) for full code-point details.')}
          </div>
        )}
      </div>
      <CalculatorNote>{L('note', '🔤 Paste ANY character — Chinese (中), accented letters (é), emoji (🎉), or symbols — to get its exact code point via codePointAt(0), decimal value, UTF-8 bytes, and UTF-16 code units. Name search covers a curated set of common symbols; U+XXXX or 0xXXXX also looks up any code point directly.')}</CalculatorNote>
    </div>
  )
}
