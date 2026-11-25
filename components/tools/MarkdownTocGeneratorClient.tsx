'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSampleSafe, selVars } from './batch12Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { MarkdownTocGeneratorL10n } from '@/lib/i18n/tools-l10n/markdown-toc-generator'

const tui = makeRegistryTui({ 'markdown-toc-generator': MarkdownTocGeneratorL10n })

// ── Markdown TOC 生成器 ──
/** B2 冷启动样例:tool-samples 未收录本工具,内置一份含 H2/H3 的短文档,开局即出 TOC */
const DEFAULT_TOC_MD = '## Install\n\n## Usage\n\n### Command-line flags\n\n## FAQ'

function githubSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[`*_~[\]()#]/g, '') // 去行内格式与括号
    .replace(/[\s]+/g, '-')
    .replace(/[^\p{L}\p{N}\-_\u00c0-\uffff]/gu, '')
}

export function MarkdownTocGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('markdown-toc-generator', locale, key, fb)
  const sample = getCalculatorSampleSafe('markdown-toc-generator')
  const [md, setMd] = useState(sample?.md ?? DEFAULT_TOC_MD)
  const [maxDepth, setMaxDepth] = useState(3)

  const { toc, count } = useMemo(() => {
    const lines = md.split(/\r?\n/)
    const items: string[] = []
    let inCode = false
    const seen = new Map<string, number>()
    for (const line of lines) {
      if (/^```/.test(line.trim())) { inCode = !inCode; continue }
      if (inCode) continue
      const m = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line)
      if (!m) continue
      const depth = m[1].length
      if (depth > maxDepth || depth < 2) continue
      // GitHub slug:去格式、小写、空格→-,重复标题加 -1 后缀
      const plain = m[2].replace(/[*_`~]/g, '').replace(/\[(.+?)\]\(.*?\)/g, '$1').trim()
      const base = githubSlug(plain)
      const n = (seen.get(base) ?? 0) + 1
      seen.set(base, n)
      const slug = n > 1 ? `${base}-${n - 1}` : base
      items.push(`${'  '.repeat(depth - 2)}- [${plain}](#${slug})`)
    }
    return { toc: items.join('\n'), count: items.length }
  }, [md, maxDepth])

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="toc-md" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Your Markdown')}</label>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs" style={{ color: 'rgb(var(--text-muted))' }}>
              {L('depthLabel', 'Max heading level')}
              <select value={maxDepth} onChange={(e) => setMaxDepth(Number(e.target.value))} aria-label={L('depthLabel', 'Max heading level')}
                className="rounded border px-2 py-1" style={selVars}>
                {[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{`H${n}`}</option>)}
              </select>
            </label>
            {sample && <button type="button" onClick={() => setMd(sample.md)} className="btn btn-secondary px-3 py-1.5 text-xs">{L('loadSample', 'Load Sample')}</button>}
          </div>
        </div>
        <textarea id="toc-md" value={md} onChange={(e) => setMd(e.target.value)} rows={10} spellCheck={false}
          placeholder={'## Install\n\n## Usage\n\n### Options'}
          className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
          style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
      </div>

      {count > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
              {L('outputLabel', 'Table of contents')} · {count}
            </span>
            <CopyButton value={toc} />
          </div>
          <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{toc}</pre>
        </div>
      )}
      {md && count === 0 && (
        <p className="text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>{L('noHeadings', 'No H2-H6 headings found above the chosen depth.')}</p>
      )}
      <CalculatorNote>{L('note', '📑 Slugs follow GitHub’s algorithm: lowercase, spaces to dashes, punctuation stripped, and duplicate headings get -1/-2 suffixes — so anchor links actually land on the right heading.')}</CalculatorNote>
    </div>
  )
}
