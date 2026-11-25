'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { getCalculatorSample } from '@/lib/tool-samples'
import { UtmLinkBuilderL10n } from '@/lib/i18n/tools-l10n/utm-link-builder'
import { txtVars, outVars } from './batch32Tools.shared'

// ─────────────────────────── UTM Link Builder ───────────────────────────

const UTM_SOURCE_SUGGESTIONS = ['google', 'facebook', 'instagram', 'linkedin', 'twitter', 'newsletter', 'youtube', 'reddit', 'tiktok', 'partner']

const UTM_MEDIUM_SUGGESTIONS = ['cpc', 'ppc', 'paid-social', 'email', 'social', 'organic', 'referral', 'display', 'affiliate', 'video']

const UTM_CAMPAIGN_SUGGESTIONS = ['spring-sale', 'black-friday', 'product-launch', 'webinar-2026', 'newsletter-2026-10', 'retargeting']

const UTM_CONTENT_SUGGESTIONS = ['banner-top', 'sidebar', 'footer-cta', 'hero-button', 'text-link', 'variant-b']

export function UtmLinkBuilderClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(UtmLinkBuilderL10n, locale, key, fb)
  const sample = getCalculatorSample('utm-link-builder')
  const [url, setUrl] = useState(sample?.url ?? 'https://example.com/pricing')
  const [source, setSource] = useState(sample?.source ?? 'newsletter')
  const [medium, setMedium] = useState(sample?.medium ?? 'email')
  const [campaign, setCampaign] = useState(sample?.campaign ?? 'october-2026-launch')
  const [term, setTerm] = useState(sample?.term ?? '')
  const [content, setContent] = useState(sample?.content ?? 'footer-cta')

  const result = useMemo(() => {
    const raw = url.trim()
    if (!raw) return { link: '', error: `⚠️ ${L('errEmpty', 'Enter a base URL first.')}`, hints: [] as string[] }
    // 无协议时按浏览器地址栏惯例补 https:// 再解析。
    // host:port 形态(example.com:8080/x、localhost:3000/dashboard)冒号前的 token
    // 含点或就是 localhost —— WHATWG URL 会把它误当 scheme,这里按 host 处理再补协议。
    const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(raw)
    const looksLikeScheme = !!schemeMatch && !schemeMatch[1].includes('.') && schemeMatch[1].toLowerCase() !== 'localhost'
    const candidate = looksLikeScheme ? raw : `https://${raw}`
    let u: URL
    try {
      u = new URL(candidate)
    } catch {
      return { link: '', error: `⚠️ ${L('errUrl', 'That does not parse as a URL. Example: https://example.com/pricing')}`, hints: [] }
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return { link: '', error: `⚠️ ${L('errProto', 'Only http:// and https:// base URLs are supported — got')} ${u.protocol}//`, hints: [] }
    }
    const pairs: Array<[string, string]> = [
      ['utm_source', source.trim()],
      ['utm_medium', medium.trim()],
      ['utm_campaign', campaign.trim()],
      ['utm_term', term.trim()],
      ['utm_content', content.trim()],
    ]
    for (const [k] of pairs) u.searchParams.delete(k)
    for (const [k, v] of pairs) if (v) u.searchParams.set(k, v)

    const hints: string[] = []
    if (!source.trim() || !medium.trim()) hints.push(L('hintRequired', 'utm_source and utm_medium are required — without both, GA4 drops the session into "direct / none" attribution.'))
    const hasUpper = [source, medium, campaign, term, content].some((v) => v.trim() !== v.trim().toLowerCase())
    if (hasUpper) hints.push(L('hintCase', 'Values are case-sensitive: "Email" and "email" become two different rows in reports. Lowercase is the convention.'))
    return { link: u.toString(), error: '', hints }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, source, medium, campaign, term, content, locale])

  const fields: Array<{ key: string; label: string; value: string; set: (v: string) => void; list?: string[]; ph: string }> = [
    { key: 'utm_source', label: 'utm_source', value: source, set: setSource, list: UTM_SOURCE_SUGGESTIONS, ph: 'newsletter' },
    { key: 'utm_medium', label: 'utm_medium', value: medium, set: setMedium, list: UTM_MEDIUM_SUGGESTIONS, ph: 'email' },
    { key: 'utm_campaign', label: 'utm_campaign', value: campaign, set: setCampaign, list: UTM_CAMPAIGN_SUGGESTIONS, ph: 'october-2026-launch' },
    { key: 'utm_term', label: 'utm_term (optional)', value: term, set: setTerm, ph: 'running+shoes' },
    { key: 'utm_content', label: 'utm_content (optional)', value: content, set: setContent, list: UTM_CONTENT_SUGGESTIONS, ph: 'footer-cta' },
  ]

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="utm-url" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('urlLabel', 'Base URL')}</label>
          {sample && (
            <button type="button" onClick={() => { setUrl(sample.url); setSource(sample.source); setMedium(sample.medium); setCampaign(sample.campaign); setTerm(sample.term ?? ''); setContent(sample.content ?? '') }} className="btn btn-secondary px-3 py-1.5 text-xs">
              {L('loadSample', 'Load Sample')}
            </button>
          )}
        </div>
        <input
          id="utm-url" type="text" value={url} onChange={(e) => setUrl(e.target.value)} spellCheck={false}
          placeholder="https://example.com/pricing"
          className="w-full rounded-lg border p-3 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
          style={txtVars}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((f) => (
          <div key={f.key}>
            <label htmlFor={`utm-${f.key}`} className="mb-1 block text-xs font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{f.label}</label>
            <input
              id={`utm-${f.key}`} type="text" value={f.value} onChange={(e) => f.set(e.target.value)} spellCheck={false} list={f.list ? `dl-${f.key}` : undefined} placeholder={f.ph}
              className="w-full rounded-lg border p-2.5 font-mono text-sm outline-none transition focus:ring-2"
              style={txtVars}
            />
            {f.list && (
              <datalist id={`dl-${f.key}`}>
                {f.list.map((v) => <option key={v} value={v} />)}
              </datalist>
            )}
          </div>
        ))}
      </div>

      {result.error ? (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">{result.error}</p>
      ) : (
        <div role="status" aria-live="polite">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('outputLabel', 'Tracked link')}</span>
            <CopyButton value={result.link} disabled={!result.link} />
          </div>
          <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap" style={outVars}>{result.link}</pre>
        </div>
      )}

      {result.hints.length > 0 && (
        <ul className="space-y-1">
          {result.hints.map((h) => (
            <li key={h} className="rounded-md border border-amber-300/60 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">💡 {h}</li>
          ))}
        </ul>
      )}
      <CalculatorNote>{L('note', '🔗 Existing query parameters on the base URL are preserved; utm_* values are URL-encoded (spaces serialize as + in query strings). Keep a spreadsheet of campaign names — consistent naming is 90% of usable reports.')}</CalculatorNote>
    </div>
  )
}
