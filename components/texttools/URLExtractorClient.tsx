'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { urlExtractorL10n } from '@/lib/i18n/tools-l10n/url-extractor'

const tui = makeRegistryTui({ 'url-extractor': urlExtractorL10n })

// ── URL 提取器 ──
/** 静态资源扩展名(图片/CSS/JS/字体等):过滤后只剩页面/接口链接 */
const STATIC_ASSET_RE = /\.(?:png|jpe?g|gif|svg|webp|avif|bmp|ico|css|js|mjs|cjs|map|jsonld|woff2?|ttf|otf|eot|mp4|webm|mov|avi|mp3|wav|ogg|pdf)(?:[?#].*)?$/i

/** 从任意 URL 提取主域名(hostname;截去子域,保留最后两段) */
function registrableDomain(u: string): string {
  try {
    const host = new URL(u).hostname.toLowerCase()
    const parts = host.split('.')
    return parts.length > 2 ? parts.slice(-2).join('.') : host
  } catch {
    return u
  }
}

export function URLExtractorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('url-extractor', locale, key, fb)
  const [text, setText] = useState('Visit https://example.com or http://test.org/page?q=1 today!')
  const [filterAssets, setFilterAssets] = useState(false)
  const [view, setView] = useState<'urls' | 'domains'>('urls')
  const pristineRef = useRef(true)
  useEffect(() => {
    if (!pristineRef.current) return
    setText(tui('url-extractor', locale, 'defaultInput', 'Visit https://example.com or http://test.org/page?q=1 today!'))
  }, [locale])

  const analysis = useMemo(() => {
    // 显式排除中文汉字、CJK 标点、全角字符与零宽字符,避免中文顿号/句号粘连进 URL
    const matches =
      text.match(/https?:\/\/[^\s<>"'、。，；：！？（）【】《》「」『』〔〕…—～\u200B-\u200D\u3000-\u303F\u3400-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]+/gi)?.map((u) => {
        // 剥掉被句子标点污染的尾部;尾部右括号按计数剥到平衡为止——
        // 既保住 Wikipedia 内嵌括号 URL,又能剥掉包住链接的那层句子右括号
        let cleaned = u.replace(/[.,;:!?~]+$/g, '')
        while (cleaned.endsWith(')')) {
          const opens = (cleaned.match(/\(/g) || []).length
          const closes = (cleaned.match(/\)/g) || []).length
          if (closes > opens) cleaned = cleaned.slice(0, -1)
          else break
        }
        return cleaned
      }).filter((u) => /^https?:\/\/[a-z0-9]/i.test(u)) ?? []
    const unique = [...new Set(matches)]
    const urls = filterAssets ? unique.filter((u) => !STATIC_ASSET_RE.test(u)) : unique
    // 唯一主域名聚合(数量降序,同数量按域名排序保证确定性)
    const counts = new Map<string, number>()
    for (const u of urls) counts.set(registrableDomain(u), (counts.get(registrableDomain(u)) ?? 0) + 1)
    const domains = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    const output = urls.length === 0
      ? ''
      : view === 'domains'
        ? domains.map(([d, n]) => `${d} ×${n}`).join('\n')
        : urls.join('\n')
    return { total: unique.length, urls, domains, output, emptyMsg: text.trim() && urls.length === 0 }
  }, [text, filterAssets, view])

  return (
    <div className="space-y-5">
      {/* 输入区 */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="ue-in" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {L('inputLabel', 'Text containing URLs')}
          </label>
          {text && (
            <button type="button" onClick={() => { pristineRef.current = false; setText('') }}
              className="-my-1 rounded-md px-2 py-1.5 text-xs text-muted-ink hover:text-red-500 dark:text-slate-400 sm:text-sm">
              {L('clear', 'Clear')}
            </button>
          )}
        </div>
        <textarea id="ue-in" value={text} spellCheck={false} rows={6}
          onChange={(e) => { pristineRef.current = false; setText(e.target.value) }}
          placeholder={L('placeholder', 'Paste text with URLs…')}
          className="w-full rounded-lg border p-4 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
          style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
      </div>

      {/* 选项行:视图切换(完整 URL / 唯一主域名)+ 静态资源过滤 */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="inline-flex overflow-hidden rounded-lg border" style={{ borderColor: 'rgb(var(--border-strong))' }} role="group" aria-label={L('viewLabel', 'View')}>
          {([['urls', L('viewUrls', 'Full URLs')], ['domains', L('viewDomains', 'Unique domains')]] as const).map(([key, label]) => (
            <button key={key} type="button" onClick={() => setView(key)} aria-pressed={view === key}
              className={`px-3.5 py-1.5 text-sm font-medium transition-colors ${view === key ? 'text-white' : ''}`}
              style={view === key
                ? { backgroundColor: 'rgb(var(--primary))' }
                : { backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text-muted))' }}>
              {label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={filterAssets} onChange={(e) => setFilterAssets(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 dark:border-slate-600" />
          {L('filterAssets', 'Filter static assets (images / CSS / JS / fonts)')}
        </label>
      </div>

      {/* 输出区 */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('outputLabel', 'Extracted URLs')}
            {analysis.urls.length > 0 && (
              <span className="ml-2 font-normal text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
                {view === 'domains'
                  ? L('domainsN', '{n} unique domains').replace('{n}', String(analysis.domains.length))
                  : L('foundN', '{n} unique').replace('{n}', analysis.urls.length.toLocaleString('en-US'))}
                {filterAssets && analysis.total > analysis.urls.length && (
                  ` · ${L('assetsN', '{n} assets hidden').replace('{n}', String(analysis.total - analysis.urls.length))}`
                )}
              </span>
            )}
          </label>
          <CopyButton value={analysis.output} disabled={!analysis.output} />
        </div>
        <textarea readOnly value={analysis.output || (analysis.emptyMsg ? L('noUrlsFound', 'No URLs found') : '')} placeholder={L('resultPlaceholder', 'Result will appear here...')} rows={6}
          className="w-full rounded-lg border-2 p-4 font-mono text-sm outline-none"
          style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }} />
      </div>

      <p className="rounded-md p-3 text-xs" style={{ backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text-subtle))' }}>
        {L('note', '🔗 Extracts all URLs from any text. Deduplicates automatically, strips trailing sentence punctuation, can hide static assets (images/CSS/JS/fonts) and group results by unique domain.')}
      </p>
    </div>
  )
}
