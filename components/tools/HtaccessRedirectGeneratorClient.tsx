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
    const escapeHost = (host: string) => host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const lines: string[] = ['<IfModule mod_rewrite.c>', 'RewriteEngine On']

    // 1) Whole-domain migration FIRST:必须在 Canonical(Always www)之前,
    //    否则旧域先被改写成 www.old-... 导致迁移失效。锚定 ^(www\.)?host$。
    if (oldDomain.trim() && newDomain.trim()) {
      const rawHost = oldDomain.trim().replace(/^https?:\/\//i, '').split(/[\s/]/)[0].replace(/^www\./i, '')
      let targetBase = newDomain.trim().replace(/\/+$/, '')
      if (!/^https?:\/\//i.test(targetBase)) targetBase = 'https://' + targetBase
      if (rawHost) {
        lines.push(
          '',
          '# Whole-domain migration',
          'RewriteCond %{HTTP_HOST} ^(www\\.)?' + escapeHost(rawHost) + '$ [NC]',
          'RewriteRule ^(.*)$ ' + targetBase + '/$1 [R=301,L]',
        )
      }
    }

    // 2) Force HTTPS:同时校验 %{HTTPS} 与反向代理 X-Forwarded-Proto,避免代理后死循环
    if (forceHttps) {
      lines.push(
        '',
        '# Force HTTPS',
        'RewriteCond %{HTTPS} off',
        'RewriteCond %{HTTP:X-Forwarded-Proto} !https [NC]',
        'RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]',
      )
    }

    // 3) Canonical host(位于迁移规则之后)
    if (canonicalWww === 'www') {
      lines.push(
        '',
        '# Canonical: add www',
        'RewriteCond %{HTTP_HOST} !^www\\. [NC]',
        'RewriteRule ^(.*)$ https://www.%{HTTP_HOST}%{REQUEST_URI} [R=301,L]',
      )
    } else if (canonicalWww === 'nonwww') {
      lines.push(
        '',
        '# Canonical: remove www',
        'RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]',
        'RewriteRule ^(.*)$ https://%1/$1 [R=301,L]',
      )
    }

    // 4) Individual page redirects
    const singles = pairs.filter((p) => p.from.trim() && p.to.trim())
      .map((p) => {
        const from = p.from.trim().replace(/^\/+|\/+$/g, '').replace(/\/{2,}/g, '/')
          .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const toRaw = p.to.trim()
        const to = /^https?:\/\//i.test(toRaw) || toRaw.startsWith('/') ? toRaw : '/' + toRaw
        return '# ' + p.from + ' → ' + p.to + '\nRewriteRule ^' + from + '/?$ ' + to + ' [R=301,L]'
      })
      .join('\n\n')
    if (singles) lines.push('', '# Individual redirects', singles)

    lines.push('</IfModule>')
    return lines.join('\n')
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
      <CalculatorNote>{L('note', '🔧 Wrapped in <IfModule mod_rewrite.c> with unified [R=301,L] flags. Whole-domain migration runs before canonical rules with an anchored host regex ^(www\.)?old-domain$; Force HTTPS also honors X-Forwarded-Proto from reverse proxies. Test with R=302 first before deploying R=301.')}</CalculatorNote>
    </div>
  )
}
