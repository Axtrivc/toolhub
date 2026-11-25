'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { selVars } from './batch13Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { HtaccessRedirectGeneratorL10n } from '@/lib/i18n/tools-l10n/htaccess-redirect-generator'

const tui = makeRegistryTui({ 'htaccess-redirect-generator': HtaccessRedirectGeneratorL10n })

// ── .htaccess 重定向生成 ──
// 行可中途删除,key 必须稳定唯一(index key 删行后受控输入焦点/内容错位)
interface RedirectPair { id: number; from: string; to: string }

let nextRedirectPairId = 1

const mkPair = (from: string, to: string): RedirectPair => ({ id: nextRedirectPairId++, from, to })

export function HtaccessRedirectGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('htaccess-redirect-generator', locale, key, fb)
  const [pairs, setPairs] = useState<RedirectPair[]>([mkPair('/old-page', '/new-page')])
  const [oldDomain, setOldDomain] = useState('https://old-example.com')
  const [newDomain, setNewDomain] = useState('https://new-example.com')
  const [forceHttps, setForceHttps] = useState(true)
  const [canonicalWww, setCanonicalWww] = useState<'none' | 'www' | 'nonwww'>('none')

  const output = useMemo(() => {
    const blocks: string[] = []
    blocks.push('RewriteEngine On')
    if (forceHttps) {
      blocks.push('\n# Force HTTPS\nRewriteCond %{HTTPS} off\nRewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]')
    }
    if (canonicalWww === 'www') {
      blocks.push('\n# Canonical: add www\nRewriteCond %{HTTP_HOST} !^www\\. [NC]\nRewriteRule ^(.*)$ https://www.%{HTTP_HOST}%{REQUEST_URI} [L,R=301]')
    } else if (canonicalWww === 'nonwww') {
      blocks.push('\n# Canonical: remove www\nRewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]\nRewriteRule ^(.*)$ https://%1/$1 [L,R=301]')
    }
    if (oldDomain.trim() && newDomain.trim()) {
      blocks.push(`\n# Whole-domain migration\nRewriteCond %{HTTP_HOST} ^${oldDomain.replace(/^https?:\/\//, '').replace(/\./g, () => '\\.')} [NC]\nRewriteRule ^(.*)$ ${newDomain}/$1 [L,R=301]`)
    }
    const singles = pairs.filter((p) => p.from.trim() && p.to.trim())
      .map((p) => {
        // 粘贴宽容:先归一前后/重复斜杠再转义。旧写法 slice(1) 会把无前导斜杠的
        // "old-page" 吞掉首字母(生成 ^ld-page/?$),匹配到错误路径;目标缺前导
        // 斜杠(且非完整 URL)时 Apache 会按相对路径解析,同样需要补上
        const from = p.from.trim().replace(/^\/+|\/+$/g, '').replace(/\/{2,}/g, '/')
          .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const toRaw = p.to.trim()
        const to = /^https?:\/\//i.test(toRaw) || toRaw.startsWith('/') ? toRaw : '/' + toRaw
        return `# ${p.from} → ${p.to}\nRewriteRule ^${from}/?$ ${to} [R=301,L]`
      })
      .join('\n\n')
    if (singles) blocks.push(`\n# Individual redirects\n${singles}`)
    return blocks.join('\n')
  }, [pairs, oldDomain, newDomain, forceHttps, canonicalWww])

  const inpCls = 'w-full rounded-lg border p-3 shadow-sm outline-none transition focus:ring-2'

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CalculatorField id="ht-old" type="text" label={L('oldDomainLabel', 'Old domain (optional)')} value={oldDomain} onChange={setOldDomain} placeholder="https://old.com" />
        <CalculatorField id="ht-new" type="text" label={L('newDomainLabel', 'New domain (optional)')} value={newDomain} onChange={setNewDomain} placeholder="https://new.com" />
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm" style={{ color: 'rgb(var(--text-muted))' }}>
          <input type="checkbox" checked={forceHttps} onChange={(e) => setForceHttps(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600 dark:border-slate-600" />
          {L('httpsToggle', 'Force HTTPS')}
        </label>
        <label className="flex items-center gap-2 text-sm" style={{ color: 'rgb(var(--text-muted))' }}>
          {L('wwwLabel', 'Canonical host:')}
          <select value={canonicalWww} onChange={(e) => setCanonicalWww(e.target.value as typeof canonicalWww)} aria-label={L('wwwLabel', 'Canonical host')}
            className="rounded border px-2 py-1" style={selVars}>
            <option value="none">{L('wwwNone', 'Leave as-is')}</option>
            <option value="www">{L('wwwAdd', 'Always www')}</option>
            <option value="nonwww">{L('wwwRemove', 'Never www')}</option>
          </select>
        </label>
      </div>

      <div className="space-y-3">
        <span className="block text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{L('pairsLabel', 'Individual page redirects')}</span>
        {pairs.map((p) => (
          <div key={p.id} className="grid grid-cols-[1fr_1fr_auto] gap-3">
            <input id={`ht-from-${p.id}`} aria-label={L('fromLabel', 'From path')} value={p.from} placeholder="/old-url"
              onChange={(e) => setPairs(pairs.map((x) => (x.id === p.id ? { ...x, from: e.target.value } : x)))} className={inpCls} style={selVars} />
            <input aria-label={L('toLabel', 'To path')} value={p.to} placeholder="/new-url"
              onChange={(e) => setPairs(pairs.map((x) => (x.id === p.id ? { ...x, to: e.target.value } : x)))} className={inpCls} style={selVars} />
            <button type="button"
              onClick={() => {
                // A-5 焦点流:删除行后焦点落到相邻行的首个输入框,避免丢到 body
                const idx = pairs.findIndex((x) => x.id === p.id)
                const neighbor = pairs[idx + 1] ?? pairs[idx - 1]
                setPairs(pairs.filter((x) => x.id !== p.id))
                if (neighbor) requestAnimationFrame(() => document.getElementById(`ht-from-${neighbor.id}`)?.focus())
              }}
              disabled={pairs.length <= 1}
              aria-label={L('removeRedirect', 'Remove redirect')}
              className="rounded-lg px-3 text-sm text-muted-ink hover:text-red-500 dark:text-muted-ink">✕</button>
          </div>
        ))}
        <button type="button" onClick={() => setPairs([...pairs, mkPair('', '')])} className="text-sm font-medium text-brand-600 hover:underline dark:text-blue-400">
          + {L('addPair', 'Add redirect')}
        </button>
      </div>

      <div role="status" aria-live="polite">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>.htaccess</span>
          <CopyButton value={output} />
        </div>
        <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{output}</pre>
      </div>
      <CalculatorNote>{L('note', '🔧 Requires Apache with mod_rewrite enabled (near-universal on shared hosting). Place your rules before any conflicting blocks. Test with R=302 first and switch to R=301 once verified, so browsers don’t cache a wrong permanent redirect.')}</CalculatorNote>
    </div>
  )
}
