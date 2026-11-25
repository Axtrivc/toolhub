'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { selVars } from './batch17AITools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { TokenVisualizerL10n } from '@/lib/i18n/tools-l10n/token-visualizer'

const tui = makeRegistryTui({ 'token-visualizer': TokenVisualizerL10n })

// ── Token 可视化 ──
const TOKEN_COLORS = [
  'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200',
  'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
  'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
  'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-950/60 dark:text-fuchsia-200',
  'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200',
  'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200',
]

// P-1 大输入防线:逐字符分词是每次按键全量重算的解析路径,超阈值直接跳过
const TV_MAX_INPUT_CHARS = 100_000

// P-2 渲染上限:上万 token 块的 DOM 会卡死移动端——只渲染前 800 块,
// 总数卡片与 Copy/Download(Copy tokens)仍基于完整 chunks,数据不丢
const TV_MAX_RENDERED_CHUNKS = 800

/** 近似分词:优先整词切分,长词按 4 字符/块,空格并入后续块(贴近 BPE 直觉) */
function chunkText(text: string): string[] {
  const chunks: string[] = []
  // 拉丁段:短词整块,长词 4 字符切(纯拉丁词与 CJK 词内夹杂的拉丁段同口径)
  const pushLatin = (s: string) => {
    if (s.length <= 5) chunks.push(s)
    else for (let i = 0; i < s.length; i += 4) chunks.push(s.slice(i, i + 4))
  }
  const words = text.split(/(\s+)/)
  for (const w of words) {
    if (!w) continue
    if (w.trim() === '') {
      // 空白并入下一块:先挂起
      chunks.push(w)
      continue
    }
    // CJK 逐字符 ~1 token
    if (/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(w)) {
      let buf = ''
      for (const ch of w) {
        if (/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch)) {
          if (buf) { pushLatin(buf); buf = '' }
          chunks.push(ch)
        } else buf += ch
      }
      if (buf) pushLatin(buf)
      continue
    }
    pushLatin(w)
  }
  // 空白并入后续块(贴近 BPE:词首空格与后词同 token,如 " hello");
  // 结尾空白没有后块,保留为独立块(真实分词器里尾随空格也常是独立 token)
  const merged: string[] = []
  let pending = ''
  for (const c of chunks) {
    if (c.trim() === '') { pending += c; continue }
    merged.push(pending + c)
    pending = ''
  }
  if (pending) merged.push(pending)
  return merged
}

export function TokenVisualizerClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('token-visualizer', locale, key, fb)
  const sample = getCalculatorSample('token-visualizer')
  const [text, setText] = useState(sample?.text ?? '')

  // P-1:超阈值跳过分词(同步重算),走告警通道;数字跟随应用语言
  const numberLocale = locale === 'en' ? 'en-US' : locale
  const tooLarge = text.length > TV_MAX_INPUT_CHARS
  const chunks = useMemo(() => (text && !tooLarge ? chunkText(text) : []), [text, tooLarge])
  const capped = chunks.length > TV_MAX_RENDERED_CHUNKS
  const visibleChunks = capped ? chunks.slice(0, TV_MAX_RENDERED_CHUNKS) : chunks
  // 全量导出(Copy tokens / Download 基于完整 chunks,而非可见的 800 块):
  // 一行一块「序号→内容」,块内空白以符号显示,保证逐行格式不被原文换行打乱
  const tokenDump = useMemo(
    () => chunks.map((c, i) => `${i + 1}\t${c.replace(/ /g, '␣').replace(/\t/g, '→').replace(/\n/g, '↵')}`).join('\n'),
    [chunks],
  )

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="tv-text" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Your text')}</label>
        <textarea id="tv-text" value={text} onChange={(e) => setText(e.target.value)} rows={4}
          placeholder="The quick brown fox doesn't jump…"
          className="w-full rounded-lg border p-4 text-sm outline-none transition focus:ring-2" style={selVars} />
      </div>

      {tooLarge && (
        <p role="alert" className="rounded-lg border-2 border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
          ⚠️ {L('inputTooLarge', 'Input exceeds {n} characters — visualization is skipped to keep typing responsive. Trim or clear the text to tokenize.')
            .replace('{n}', TV_MAX_INPUT_CHARS.toLocaleString(numberLocale))}
        </p>
      )}

      {!tooLarge && chunks.length > 0 && (
        <div role="status" aria-live="polite" className="space-y-3">
          {/* E1:光秃的 token 数字难自评,补字符数 sublabel 给出"每 token 约几字符"的参照 */}
          <ResultCard
            label={L('approxTokens', 'Approximate tokens')}
            highlight
            value={String(chunks.length)}
            sublabel={`${[...text].length.toLocaleString(numberLocale)} ${L('charactersLabel', 'characters')}`}
          />
          <div className="flex flex-wrap gap-1 rounded-lg border p-4 font-mono text-sm" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))' }}>
            {visibleChunks.map((c, i) => (
              <span
                key={i}
                className={`rounded px-1.5 py-0.5 ${TOKEN_COLORS[i % TOKEN_COLORS.length]}`}
                title={L('chunkTitle', 'chunk {n}').replace('{n}', String(i + 1))}
              >
                {c.replace(/ /g, '␣')}
              </span>
            ))}
          </div>
          {capped && (
            <p role="status" className="text-xs font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
              {L('renderCapped', 'Showing the first {shown} of {total} blocks so rendering stays fast — Copy tokens / Download below keeps all {total}.')
                .replace('{shown}', TV_MAX_RENDERED_CHUNKS.toLocaleString(numberLocale))
                .replace(/\{total\}/g, chunks.length.toLocaleString(numberLocale))}
            </p>
          )}
          <p className="text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
            {L('hint', 'Each colored block ≈ one token. Whitespace shown as ␣ merges into the following token — roughly how BPE tokenizers behave.')}
          </p>
          <ResultActions summary={tokenDump} filename="tokens.txt" downloadContent={tokenDump} mime="text/plain;charset=utf-8;" copyLabel={L('copyTokens', 'Copy tokens')} />
        </div>
      )}
      <CalculatorNote>{L('note', '🎨 This is a close visual approximation (words ≤5 chars = one token, longer words split at 4 characters, CJK ≈ 1 token/char), not the exact tokenizer of any specific model — use the GPT Token Counter for cost math. Great for building intuition about why some phrases cost more.')}</CalculatorNote>
    </div>
  )
}
