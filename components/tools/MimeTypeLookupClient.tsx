'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { MimeTypeLookupL10n } from '@/lib/i18n/tools-l10n/mime-type-lookup'

const tui = makeRegistryTui({ 'mime-type-lookup': MimeTypeLookupL10n })

// ── MIME 类型查询 ──
const MIME_DB: [string, string][] = [
  ['.aac', 'audio/aac'], ['.avi', 'video/x-msvideo'], ['.bin', 'application/octet-stream'],
  ['.bmp', 'image/bmp'], ['.bz2', 'application/x-bzip2'], ['.css', 'text/css'],
  ['.csv', 'text/csv'], ['.doc', 'application/msword'],
  ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['.eot', 'application/vnd.ms-fontobject'], ['.epub', 'application/epub+zip'],
  ['.gif', 'image/gif'], ['.gz', 'application/gzip'], ['.htm/.html', 'text/html'],
  ['.ico', 'image/vnd.microsoft.icon'],
  ['.ics', 'text/calendar'], ['.jar', 'application/java-archive'],
  ['.jpeg/.jpg', 'image/jpeg'], ['.js', 'text/javascript'], ['.json', 'application/json'],
  ['.jsonld', 'application/ld+json'], ['.mjs', 'text/javascript'],
  ['.mp3', 'audio/mpeg'], ['.mp4', 'video/mp4'], ['.mpeg', 'video/mpeg'],
  ['.odp', 'application/vnd.oasis.opendocument.presentation'],
  ['.ods', 'application/vnd.oasis.opendocument.spreadsheet'],
  ['.odt', 'application/vnd.oasis.opendocument.text'],
  ['.oga', 'audio/ogg'], ['.ogv', 'video/ogg'], ['.otf', 'font/otf'],
  ['.png', 'image/png'], ['.pdf', 'application/pdf'], ['.rar', 'application/vnd.rar'],
  ['.rtf', 'application/rtf'], ['.svg', 'image/svg+xml'], ['.tar', 'application/x-tar'],
  ['.tif/.tiff', 'image/tiff'], ['.ts', 'video/mp2t'],
  ['.ttf', 'font/ttf'],
  ['.txt', 'text/plain'], ['.wasm', 'application/wasm'], ['.wav', 'audio/wav'],
  ['.weba', 'audio/webm'], ['.webm', 'video/webm'], ['.webmanifest', 'application/manifest+json'],
  ['.webp', 'image/webp'], ['.woff', 'font/woff'], ['.woff2', 'font/woff2'],
  ['.xhtml', 'application/xhtml+xml'], ['.xls', 'application/vnd.ms-excel'],
  ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['.xml', 'application/xml'], ['.zip', 'application/zip'], ['.7z', 'application/x-7z-compressed'],
]

export function MimeTypeLookupClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('mime-type-lookup', locale, key, fb)
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()

  const results = useMemo(() => {
    const db = MIME_DB as Array<[string, string]>
    if (!query) return db
    return db.filter(([ext, mime]) => ext.includes(query) || mime.toLowerCase().includes(query))
  }, [query])

  return (
    <div className="space-y-5">
      <input
        type="search" value={q} onChange={(e) => setQ(e.target.value)}
        placeholder={L('searchPlaceholder', 'Search extension (.svg) or type (image/)…')}
        aria-label={L('searchPlaceholder', 'Search extension or MIME type')}
        className="w-full rounded-lg border p-3 shadow-sm outline-none transition focus:ring-2"
        style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
      />
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))' }}>
              <th scope="col" className="px-4 py-2 font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('thExt', 'Extension')}</th>
              <th scope="col" className="px-4 py-2 font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('thMime', 'MIME type')}</th>
              <th aria-hidden="true" className="w-16 px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {results.map(([ext, mime]) => (
              <tr key={ext} className="border-b last:border-b-0" style={{ borderColor: 'rgb(var(--border))' }}>
                <td className="px-4 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text))' }}>{ext}</td>
                <td className="px-4 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text))' }}>{mime}</td>
                <td className="px-2 py-2 text-right"><CopyButton value={mime} /></td>
              </tr>
            ))}
            {results.length === 0 && (
              <tr><td colSpan={3} className="px-4 py-4 text-center text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>{L('noMatch', 'No matching types')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <CalculatorNote>{L('note', '🌐 Common gotchas: .js is now officially text/javascript (not application/javascript), fonts are font/* since 2017, and .webp is image/webp — some old server defaults still get these wrong.')}</CalculatorNote>
    </div>
  )
}
