'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { getCalculatorSample } from '@/lib/tool-samples'
import { CssMinifierL10n } from '@/lib/i18n/tools-l10n/css-minifier'
import { txtVars, outVars } from './batch32Tools.shared'

// ─────────────────────────── CSS Minifier ───────────────────────────

function minifyCss(css: string): string {
  const kept: string[] = []
  // 先把 /*! 重要注释 */ 与字符串抽成占位符,后续任何空白/注释操作都不会碰到内容
  let s = css
    .replace(/\/\*![\s\S]*?\*\//g, (m) => { kept.push(m); return `\u0001${kept.length - 1}\u0001` })
    .replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, (m) => { kept.push(m); return `\u0001${kept.length - 1}\u0001` })
  // 去普通注释 → 折叠空白
  s = s
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .trim()
  // 保护 CSS 自定义属性(--*:)的值:token 流中的 0px、0.5 等不能按普通长度单位规则剥离!
  // 占位符 \u0002N\u0002 不含冒号/分号/花括号/空格,跳过下面全部空白与零值单位折叠步骤。
  const customProps: string[] = []
  s = s.replace(/--[A-Za-z0-9_-]+\s*:\s*[^;{}]+/g, (m) => {
    customProps.push(m.replace(/^(\s*--[A-Za-z0-9_-]+\s*):\s*/, '$1:').trim())
    return `\u0002${customProps.length - 1}\u0002`
  })
  // 删除安全标点旁的空格
  s = s
    .replace(/ *\{ */g, '{')
    .replace(/ *\} */g, '}')
    .replace(/ ?; ?/g, ';')
    .replace(/ ?, ?/g, ',')
    .replace(/: /g, ':')
    .replace(/ ?\)/g, ')')
    .replace(/\( /g, '(')
    .replace(/ ?> ?/g, '>')
  // 注意:故意不动 + 与 - 两侧的空格 —— calc() 语法要求它们存在
  // 末分号、空规则、零值折叠(绝对单位,不含 %,flex-basis 里 0% 与 0 不等价)
  s = s
    .replace(/;}/g, '}')
    .replace(/(^|\})([^{}]*)\{\}/g, '$1')
    .replace(/(^|[: ,(;{])0(?:px|em|rem|vh|vw|vmin|vmax|cm|mm|q|in|pt|pc|ch|ex)(?=[;}), ]|$)/g, '$10')
    .replace(/(^|[: ,(;{])0\.(?=\d)/g, '$1.')
  // 还原自定义属性值(先于 \u0001 还原,使其中的字符串占位符一并恢复),再还原字符串与重要注释
  s = s.replace(/\u0002(\d+)\u0002/g, (_, i) => customProps[Number(i)] ?? '')
  s = s.replace(/\u0001(\d+)\u0001/g, (_, i) => kept[Number(i)] ?? '')
  return s
}

const DEFAULT_CSS = `/* Base card styles */
.card {
  padding: 0px;
  margin: 0 auto;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  font-family: "Open Sans", sans-serif;
}

.card__title {
  font-size: 1.5rem;
  line-height: 1.2;
  letter-spacing: 0.02em;
}

/*! keep this banner after minify */
@media (max-width: 600px) {
  .card {
    width: calc(100% - 32px);
  }
}`

export function CssMinifierClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(CssMinifierL10n, locale, key, fb)
  const sample = getCalculatorSample('css-minifier')
  const [css, setCss] = useState(sample?.css ?? DEFAULT_CSS)

  const result = useMemo(() => {
    if (!css.trim()) return null
    if (css.length > 300_000) return { out: `⚠️ ${L('tooLarge', 'Input is too large — the supported size is up to 300,000 characters.')}`, inB: 0, outB: 0, pct: 0 }
    const out = minifyCss(css)
    const enc = new TextEncoder()
    const inB = enc.encode(css).length
    const outB = enc.encode(out).length
    const pct = inB > 0 ? ((inB - outB) / inB) * 100 : 0
    return { out, inB, outB, pct }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [css, locale])

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="css-in" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Your CSS')}</label>
          {sample && <button type="button" onClick={() => setCss(sample.css)} className="btn btn-secondary px-3 py-1.5 text-xs">{L('loadSample', 'Load Sample')}</button>}
        </div>
        <textarea id="css-in" value={css} onChange={(e) => setCss(e.target.value)} rows={10} spellCheck={false}
          placeholder={'.card { padding: 0px; }'}
          className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
          style={txtVars} />
      </div>

      {result && (
        <div role="status" aria-live="polite" className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <ResultCard label={L('statsIn', 'Bytes in')} value={result.inB ? result.inB.toLocaleString('en-US') : '—'} />
            <ResultCard label={L('statsOut', 'Bytes out')} value={result.inB ? result.outB.toLocaleString('en-US') : '—'} />
            <ResultCard label={L('statsSaved', 'Saved')} value={result.inB ? `${result.pct.toFixed(1)}%` : '—'} highlight />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('outputLabel', 'Minified CSS')}</span>
              <CopyButton value={result.out} />
            </div>
            <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap" style={outVars}>{result.out}</pre>
          </div>
        </div>
      )}
      <ResultActions summary={result?.out ?? ''} filename="styles.min.css" downloadContent={result?.out ?? ''} mime="text/css;charset=utf-8;" disabled={!result?.out} />
      <CalculatorNote>{L('note', '🛡️ Conservative by design: strings and /*! banners are protected before any whitespace work, calc() keeps the spaces its grammar requires, and 0% is never folded to 0 (they differ inside flex-basis). No aggressive rule merging, so output stays valid on the first try.')}</CalculatorNote>
    </div>
  )
}
