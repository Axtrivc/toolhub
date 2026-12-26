'use client'

import { useState, useMemo, useCallback } from 'react'
import { CopyButton } from '@/components/CopyButton'
import { LoadSampleButton } from '@/components/LoadSampleButton'
import { ResultActions } from '@/components/ResultActions'
import { useApp } from '@/components/providers/AppProviders'
import { tuiFromEntry, type ToolL10n } from '@/lib/i18n/tool-l10n-core'
import { textCleanerL10n } from '@/lib/i18n/tools-l10n/text-cleaner'

/**
 * Deep Text Cleaner(组件名 TextScrubber,与既有 TextCleanerClient 区分)
 *
 * 可切换的清洗管道:emoji/象形符号、变音符、特殊字符(可配置保留集)、
 * 多余空格、行首尾空白、空行、URL、HTML 标签、小写化。100% 本地。
 */

const SAMPLE_TEXT = `<p>Hello   WORLD!! 🎉🚀 Check this: https://example.com/page?id=42</p>

Café  naïve   résumé — the QUICK brown fox 🦊 jumps over the lazy dog...


<b>Warning:</b>   Too    many     spaces here 😅 & weird © symbols ™ everywhere!!

Visit www.example.com or email <i>someone@example.com</i> for details ✉️`

// Emoji:扩展象形文字 + 杂项符号(U+2600-27BF)+ 符号箭头(U+2B00-2BFF)
// + 地区指示符/肤色(U+1F1E6-1F1FF, U+1F3FB-1F3FF)+ 变体选择符(U+FE00-FE0F)+ ZWJ
// + 组合用键帽(U+20E3,"1️⃣" 类 keycap 序列的组成部分)
const EMOJI_RE =
  /[☀-➿⬀-⯿\u20E3️‍\p{Extended_Pictographic}🇦-🇿🏻-🏿]/gu
// www. 前必须是行首/空白/开括号(捕获组而非 lookbehind,兼容旧 Safari),
// 否则会把「Awwww. cute」这类词中 www. 误当 URL
const URL_RE = /(?:https?:\/\/|(^|[\s<(])www\.)[^\s<>"']+/gi
const HTML_TAG_RE = /<\/?[a-zA-Z][^>]*>/g
const DIACRITICS_RE = /[̀-ͯ]/g

interface CleanOptions {
  stripEmojis: boolean
  removeAccents: boolean
  removeSpecial: boolean
  keepChars: string
  collapseSpaces: boolean
  trimLines: boolean
  removeEmptyLines: boolean
  stripUrls: boolean
  stripHtml: boolean
  lowercase: boolean
  dedupeLines: boolean
  sortOrder: 'none' | 'asc' | 'desc' | 'numeric'
  joinMode: 'newline' | 'space' | 'single' | 'custom'
  joinSeparator: string
}

function escapeForCharClass(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')
}

function cleanText(input: string, opts: CleanOptions): string {
  let out = input
  if (opts.stripHtml) out = out.replace(HTML_TAG_RE, '')
  // 命中 www. 分支时保留捕获的前导分隔符(空格/括号),只删 URL 本身
  if (opts.stripUrls) out = out.replace(URL_RE, (_m, sep?: string) => sep ?? '')
  if (opts.stripEmojis) out = out.replace(EMOJI_RE, '')
  if (opts.removeAccents) out = out.normalize('NFD').replace(DIACRITICS_RE, '')
  if (opts.removeSpecial) {
    const keep = escapeForCharClass(opts.keepChars)
    try {
      // 用 Unicode 属性保留所有语言文字(\p{L} 含汉字)而非仅 ASCII,
      // 否则中文/日文等非拉丁文本会被整篇当作「特殊字符」删光。
      out = out.replace(new RegExp(`[^\\p{L}\\p{N}\\s${keep}]`, 'gu'), '')
    } catch {
      // 保底:理论上 escape 后不会失败
      out = out.replace(/[^a-zA-Z0-9\s]/g, '')
    }
  }
  if (opts.lowercase) out = out.toLowerCase()
  if (opts.collapseSpaces) out = out.replace(/[^\S\n]+/g, ' ')
  if (opts.trimLines) out = out.split('\n').map((l) => l.trim()).join('\n')
  if (opts.removeEmptyLines) out = out.split('\n').filter((l) => l.trim() !== '').join('\n')
  // 合并自 remove-duplicate-lines / sort-lines 的行级操作:去重 → 排序(A–Z / Z–A) → Join(含合并单行与自定义分隔)
  if (opts.dedupeLines || opts.sortOrder !== 'none' || opts.joinMode !== 'newline') {
    let lines = out ? out.split('\n') : []
    if (opts.dedupeLines) {
      const seen = new Set<string>()
      lines = lines.filter((l) => {
        if (seen.has(l)) return false
        seen.add(l)
        return true
      })
    }
    if (opts.sortOrder === 'asc') lines = [...lines].sort((a, b) => a.localeCompare(b))
    else if (opts.sortOrder === 'desc') lines = [...lines].sort((a, b) => b.localeCompare(a))
    else if (opts.sortOrder === 'numeric') lines = [...lines].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    if (opts.joinMode === 'single') return lines.join(' ').replace(/\s+/g, ' ').trim()
    if (opts.joinMode === 'space') return lines.join(' ')
    if (opts.joinMode === 'custom') return lines.join(opts.joinSeparator)
    return lines.join('\n')
  }
  return out
}

interface ToggleDef {
  key: 'stripEmojis' | 'removeAccents' | 'removeSpecial' | 'collapseSpaces' | 'trimLines' | 'removeEmptyLines' | 'stripUrls' | 'stripHtml' | 'lowercase' | 'dedupeLines'
  label: string
  hint: string
}

const TOGGLES: ToggleDef[] = [
  { key: 'stripEmojis', label: 'Strip emojis & pictographs', hint: 'Removes 😀 symbols, dingbats, flags' },
  { key: 'removeAccents', label: 'Remove accents & diacritics', hint: 'café → cafe, naïve → naive' },
  { key: 'removeSpecial', label: 'Remove special characters', hint: 'Keep letters (incl. Chinese), digits, spaces + your list' },
  { key: 'stripUrls', label: 'Strip URLs', hint: 'Removes http(s):// and www. links' },
  { key: 'stripHtml', label: 'Strip HTML tags', hint: '<b>bold</b> → bold' },
  { key: 'lowercase', label: 'Convert to lowercase', hint: 'ABC → abc' },
  { key: 'collapseSpaces', label: 'Collapse multiple spaces', hint: 'a    b → a b' },
  { key: 'trimLines', label: 'Trim each line', hint: 'Removes leading/trailing whitespace per line' },
  { key: 'removeEmptyLines', label: 'Remove empty lines', hint: 'Deletes blank lines' },
  { key: 'dedupeLines', label: 'Remove duplicate lines', hint: 'Keeps first occurrence of each line (case-sensitive)' },
]

const inputStyle = {
  borderColor: 'rgb(var(--border-strong))',
  backgroundColor: 'rgb(var(--bg-card))',
  color: 'rgb(var(--text))',
}

export function TextScrubberClient({
  slug = 'text-cleaner',
  // slug 未注册/未传 → 回退英文原值(与全量表未注册行为一致)
  l10n = textCleanerL10n,
}: {
  slug?: string
  l10n?: ToolL10n
}) {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(l10n, locale, key, fb)
  const [input, setInput] = useState('')
  const [opts, setOpts] = useState<CleanOptions>({
    stripEmojis: false,
    removeAccents: false,
    removeSpecial: false,
    keepChars: `.,!?-'"`,
    collapseSpaces: true,
    trimLines: true,
    removeEmptyLines: true,
    stripUrls: false,
    stripHtml: false,
    lowercase: false,
    dedupeLines: false,
    sortOrder: 'none',
    joinMode: 'newline',
    joinSeparator: ', ',
  })

  const output = useMemo(() => cleanText(input, opts), [input, opts])

  const toggle = useCallback((key: ToggleDef['key']) => {
    setOpts((prev) => ({ ...prev, [key]: !prev[key] }))
  }, [])

  const setKeepChars = useCallback((v: string) => {
    setOpts((prev) => ({ ...prev, keepChars: v }))
  }, [])

  const handleLoadSample = useCallback(() => {
    setInput(SAMPLE_TEXT)
    setOpts((prev) => ({
      ...prev,
      stripEmojis: true,
      removeAccents: true,
      stripUrls: true,
      stripHtml: true,
    }))
  }, [])

  return (
    <div className="space-y-5">
      {/* 输入区 */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="scrub-input" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('inputLabel', 'Paste messy text')}
          </label>
          <div className="flex items-center gap-2">
            <LoadSampleButton onLoad={handleLoadSample} variant="compact" />
            {input && (
              <button
                type="button"
                onClick={() => setInput('')}
                className="-my-1 rounded-md px-2 py-1.5 text-xs hover:text-red-500 sm:text-sm"
                style={{ color: 'rgb(var(--text-subtle))' }}
              >
                {L('clear', 'Clear')}
              </button>
            )}
          </div>
        </div>
        <textarea
          id="scrub-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={L('placeholder', 'Paste or type the text you want to clean…')}
          rows={8}
          spellCheck={false}
          className="w-full rounded-lg border p-4 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
          style={inputStyle}
        />
      </div>

      {/* 清洗选项 */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {TOGGLES.map((t) => (
          <label
            key={t.key}
            className="flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm transition"
            style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))' }}
          >
            <input
              type="checkbox"
              checked={opts[t.key]}
              onChange={() => toggle(t.key)}
              className="mt-0.5 h-4 w-4 accent-blue-600"
            />
            <span>
              <span className="block font-medium" style={{ color: 'rgb(var(--text))' }}>{L(`toggle.${t.key}`, t.label)}</span>
              {/* pre-wrap 保留 collapseSpaces 示例中的连续空格("a    b → a b"),否则被 HTML 折叠 */}
              <span className="block whitespace-pre-wrap text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>{L(`toggleHint.${t.key}`, t.hint)}</span>
            </span>
          </label>
        ))}
      </div>

      {/* 行排序与 Join(承接 remove-duplicate-lines / sort-lines 功能) */}
      <div className="grid grid-cols-1 gap-4 rounded-lg border p-4 sm:grid-cols-2" style={{ borderColor: 'rgb(var(--border))' }}>
        <div>
          <label htmlFor="tc-sort-order" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Sort lines</label>
          <select id="tc-sort-order" value={opts.sortOrder} onChange={(e) => setOpts((prev) => ({ ...prev, sortOrder: e.target.value as CleanOptions['sortOrder'] }))} className="w-full rounded-lg border p-2.5 text-sm" style={inputStyle}>
            <option value="none">No sorting</option>
            <option value="asc">A–Z (alphabetical ascending)</option>
            <option value="desc">Z–A (alphabetical descending)</option>
            <option value="numeric">Numeric order (9 before 10)</option>
          </select>
        </div>
        <div>
          <label htmlFor="tc-join-mode" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Join</label>
          <select id="tc-join-mode" value={opts.joinMode} onChange={(e) => setOpts((prev) => ({ ...prev, joinMode: e.target.value as CleanOptions['joinMode'] }))} className="w-full rounded-lg border p-2.5 text-sm" style={inputStyle}>
            <option value="newline">Newlines (keep multi-line)</option>
            <option value="space">Spaces (paragraph)</option>
            <option value="single">Single line (merge all lines)</option>
            <option value="custom">Custom separator</option>
          </select>
        </div>
        {opts.joinMode === 'custom' && (
          <div className="sm:col-span-2">
            <label htmlFor="tc-join-sep" className="mb-1.5 block text-xs font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Join separator</label>
            <input id="tc-join-sep" type="text" value={opts.joinSeparator} onChange={(e) => setOpts((prev) => ({ ...prev, joinSeparator: e.target.value }))} className="w-full rounded-lg border p-2.5 font-mono text-sm" style={inputStyle} />
          </div>
        )}
      </div>

      {/* 特殊字符保留集 */}
      {opts.removeSpecial && (
        <div>
          <label htmlFor="scrub-keep" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('keepLabel', 'Characters to keep (besides letters, digits, spaces)')}
          </label>
          <input
            id="scrub-keep"
            type="text"
            value={opts.keepChars}
            onChange={(e) => setKeepChars(e.target.value)}
            spellCheck={false}
            className="w-full max-w-md rounded-lg border p-3 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
            style={inputStyle}
          />
        </div>
      )}

      {/* 输出区 */}
      {input && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>
              {L('cleanedText', 'Cleaned text')} — {input.length.toLocaleString('en-US')} {L('chars', 'chars')} → {output.length.toLocaleString('en-US')} {L('chars', 'chars')}
              <span style={{ color: 'rgb(var(--text-subtle))' }}>
                {' '}({(input.length - output.length).toLocaleString('en-US')} {L('removed', 'removed')})
              </span>
            </span>
            <CopyButton value={output} label={L('copy', 'Copy')} />
          </div>
          <textarea
            id="scrub-output"
            readOnly
            aria-label={L('cleanedText', 'Cleaned text')}
            value={output}
            rows={8}
            spellCheck={false}
            className="w-full rounded-lg border p-4 font-mono text-sm shadow-sm outline-none"
            style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}
          />
          <ResultActions
            summary={output}
            filename="cleaned.txt"
            downloadContent={output}
            disabled={!output}
            copyLabel={L('copyCleaned', 'Copy cleaned text')}
          />
        </div>
      )}

      <p className="rounded-md p-3 text-xs" style={{ backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text-subtle))' }}>
        {L('note', '🔒 100% client-side — your text never leaves your browser. Includes line deduplication, A–Z / Z–A sorting, and Join (single-line merge or custom separator).')}
      </p>
    </div>
  )
}
