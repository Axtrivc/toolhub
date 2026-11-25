'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { selVars } from './batch16AITools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { MarkdownFenceExtractorL10n } from '@/lib/i18n/tools-l10n/markdown-fence-extractor'

const tui = makeRegistryTui({ 'markdown-fence-extractor': MarkdownFenceExtractorL10n })

// ══════════════ Code Block Extractor ══════════════
interface FenceBlock { lang: string; code: string }

function extractFences(md: string): FenceBlock[] {
  const blocks: FenceBlock[] = []
  // ```lang ... ``` (允许内部缩进 fence 用 ~~~ 的场景不展开,常规即可)
  // 语言标签字符集含 # 与 .:LLM 常输出 ```c# / ```vb.net / ```node.js,
  // 旧集合漏掉后整个代码块被静默丢弃
  const re = /```([A-Za-z0-9_+#.-]*)[ \t]*\n([\s\S]*?)```/g
  let m: RegExpExecArray | null
  while ((m = re.exec(md)) !== null) {
    blocks.push({ lang: (m[1] || 'text').toLowerCase(), code: m[2].replace(/\n$/, '') })
  }
  return blocks
}

export function FenceExtractorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('markdown-fence-extractor', locale, key, fb)
  const sample = getCalculatorSample('markdown-fence-extractor')
  const [md, setMd] = useState(sample?.md ?? '')
  const [filter, setFilter] = useState('')

  const blocks = useMemo(() => extractFences(md), [md])
  const shown = useMemo(
    () => (filter.trim() ? blocks.filter((b) => b.lang.includes(filter.trim().toLowerCase())) : blocks),
    [blocks, filter],
  )
  const langs = useMemo(() => [...new Set(blocks.map((b) => b.lang))].sort(), [blocks])

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="fx-in" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Markdown / AI answer')}</label>
        <textarea id="fx-in" value={md} onChange={(e) => setMd(e.target.value)} rows={8} spellCheck={false}
          placeholder={'Here is the solution:\n```python\nprint("hello")\n```\nAnd a test:\n```bash\npnpm test\n```'}
          className="w-full rounded-lg border p-4 font-mono text-xs outline-none transition focus:ring-2" style={selVars} />
      </div>

      {blocks.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>{L('filterBy', 'Filter language:')}</span>
          <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="py" aria-label={L('filterBy', 'Filter language')}
            className="w-24 rounded border px-2 py-1 text-xs" style={selVars} />
          {langs.map((l) => (
            <button key={l} type="button" onClick={() => setFilter(filter === l ? '' : l)} aria-pressed={filter === l}
              className={`rounded-full border px-2.5 py-1.5 font-mono text-xs transition ${filter === l ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''}`}
              style={filter === l ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
              {l}
            </button>
          ))}
        </div>
      )}

      {shown.length > 0 ? (
        <div className="space-y-4">
          {shown.map((b, i) => (
            <div key={i}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono text-xs font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{b.lang} · {b.code.split('\n').length} {L('lines', 'lines')}</span>
                <CopyButton value={b.code} />
              </div>
              <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-xs whitespace-pre" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{b.code}</pre>
            </div>
          ))}
          <ResultActions
            summary={shown.map((b) => `### ${b.lang}\n${b.code}`).join('\n\n')}
            filename="code-blocks.txt"
            downloadContent={shown.map((b) => b.code).join('\n\n')}
            copyLabel={L('copyAll', 'Copy all')}
          />
        </div>
      ) : md.trim() ? (
        <p className="text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>{L('noBlocks', 'No fenced code blocks found.')}</p>
      ) : null}
      <CalculatorNote>{L('note', '🧾 Works on any Markdown with triple-backtick fences — ChatGPT/Claude answers, README files, docs. The language chip filters (e.g. "py" matches python); indented 4-space code blocks are intentionally ignored.')}</CalculatorNote>
    </div>
  )
}
