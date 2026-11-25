'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { HttpStatusCodeLookupL10n } from '@/lib/i18n/tools-l10n/http-status-code-lookup'
import { txtVars } from './batch32Tools.shared'

// ─────────────────────────── HTTP Status Code Lookup ───────────────────────────

interface StatusRow { code: number; name: string; cause: string; tip: string }

const HTTP_STATUS_DB: StatusRow[] = [
  { code: 100, name: 'Continue', cause: 'Client sent Expect: 100-continue; the server invites the request body.', tip: 'Interim only — the real status arrives after the body.' },
  { code: 101, name: 'Switching Protocols', cause: 'Upgrade header negotiated a protocol switch (HTTP → WebSockets).', tip: 'Check the Upgrade and Connection response headers.' },
  { code: 102, name: 'Processing', cause: 'WebDAV: request received and in progress, but slow.', tip: 'Wait — a final status follows; do not retry yet.' },
  { code: 103, name: 'Early Hints', cause: 'Server sends hint headers (e.g. Link: preload) before the final response.', tip: 'Use it to warm preloads while the app builds the page.' },
  { code: 200, name: 'OK', cause: 'The request succeeded and the body carries the result.', tip: 'Not a freshness promise — read Cache-Control before caching.' },
  { code: 201, name: 'Created', cause: 'POST or PUT created a resource; Location points at it.', tip: 'Follow Location to fetch the new resource URL.' },
  { code: 202, name: 'Accepted', cause: 'Queued for async processing; not finished yet.', tip: 'Poll a status endpoint or subscribe to a webhook.' },
  { code: 203, name: 'Non-Authoritative Information', cause: 'A proxy returned a transformed copy, not the origin\'s exact payload.', tip: 'Treat metadata (headers) as possibly stale.' },
  { code: 204, name: 'No Content', cause: 'Success with an intentionally empty body (DELETE, PUT).', tip: '204 must have no body — use 200 with a body if you need one.' },
  { code: 205, name: 'Reset Content', cause: 'Success; the client should reset the form that sent the request.', tip: 'Rare today; mostly legacy form flows.' },
  { code: 206, name: 'Partial Content', cause: 'A Range request was satisfied; Content-Range describes the slice.', tip: 'Resume downloads with Range + If-Range validators.' },
  { code: 207, name: 'Multi-Status', cause: 'WebDAV (RFC 4918): several operations reported together in one XML body.', tip: 'Parse the <d:response> elements — per-resource statuses live inside.' },
  { code: 208, name: 'Already Reported', cause: 'WebDAV bindings (RFC 5842): members already enumerated earlier are omitted.', tip: 'Prevents infinite loops when a collection binds to itself.' },
  { code: 226, name: 'IM Used', cause: 'RFC 3229 delta encoding: the served instance is an incremental manipulation.', tip: 'Rare — needs A-IM support on both client and server.' },
  { code: 300, name: 'Multiple Choices', cause: 'The resource has several representations and the server lists them.', tip: 'Rare — servers usually pick via content negotiation.' },
  { code: 301, name: 'Moved Permanently', cause: 'The URL changed for good; search engines transfer link equity.', tip: 'Update sitemaps and bookmarks; keep the redirect indefinitely.' },
  { code: 302, name: 'Found', cause: 'Temporary redirect; historic behavior may switch POST to GET.', tip: 'Need the method preserved? Use 307 instead.' },
  { code: 303, name: 'See Other', cause: 'Redirect to a different URL with GET (Post/Redirect/Get pattern).', tip: 'The classic PRG partner after a form POST.' },
  { code: 304, name: 'Not Modified', cause: 'Conditional headers (If-None-Match) matched the ETag — cache still fresh.', tip: 'No body by design; this is a full-download avoided.' },
  { code: 305, name: 'Use Proxy', cause: 'Obsolete security risk; modern clients ignore it.', tip: 'Do not implement — listed for completeness.' },
  { code: 307, name: 'Temporary Redirect', cause: 'Like 302 but the method and body are preserved.', tip: 'The correct way to redirect a POST temporarily.' },
  { code: 308, name: 'Permanent Redirect', cause: 'Like 301 but the method and body are preserved.', tip: 'Prefer over 301 for permanent non-GET redirects.' },
  { code: 400, name: 'Bad Request', cause: 'Malformed syntax the server refuses to process.', tip: 'Log the exact body you sent; validate client-side too.' },
  { code: 401, name: 'Unauthorized', cause: 'Really means unauthenticated: missing or invalid credentials.', tip: 'Check WWW-Authenticate; refresh the token, then retry.' },
  { code: 402, name: 'Payment Required', cause: 'Reserved since 1997; de facto "paid plan required" in commercial APIs.', tip: 'Expect it behind API paywalls, not from browsers.' },
  { code: 403, name: 'Forbidden', cause: 'The server knows who you are and still refuses (permissions, IP rules).', tip: 'Unlike 401, re-authenticating will not necessarily fix it.' },
  { code: 404, name: 'Not Found', cause: 'No resource at this URI — or it exists and is hidden deliberately.', tip: 'Check casing, trailing slashes, and auth masking.' },
  { code: 405, name: 'Method Not Allowed', cause: 'The URI exists but not for that verb (e.g. POST to a GET-only route).', tip: 'The Allow header lists supported methods.' },
  { code: 406, name: 'Not Acceptable', cause: 'No representation matches your Accept headers.', tip: 'Content negotiation failed — loosen the Accept value.' },
  { code: 407, name: 'Proxy Authentication Required', cause: 'A proxy in front of the origin demands credentials.', tip: 'Send Proxy-Authorization, not Authorization.' },
  { code: 408, name: 'Request Timeout', cause: 'The client took too long to finish sending the request.', tip: 'Usually flaky networks; safe to retry idempotent calls.' },
  { code: 409, name: 'Conflict', cause: 'State clash: duplicate key, stale version, edit collision.', tip: 'Read the body — it usually names the conflicting field.' },
  { code: 410, name: 'Gone', cause: 'Deliberately removed; stronger than 404 — do not ask again.', tip: 'SEO signal to delist the URL for good.' },
  { code: 411, name: 'Length Required', cause: 'Server demands Content-Length and refuses chunked framing.', tip: 'Send Content-Length, or fix your chunked encoding.' },
  { code: 412, name: 'Precondition Failed', cause: 'An If-Match / If-Unmodified-Match guard rejected the write.', tip: 'Optimistic concurrency — refetch, merge, retry.' },
  { code: 413, name: 'Content Too Large', cause: 'Request body exceeds the server\'s size limit.', tip: 'Raise the server limit or upload in parts.' },
  { code: 414, name: 'URI Too Long', cause: 'The address exceeds what the server will parse.', tip: 'Move oversized query data into a POST body.' },
  { code: 415, name: 'Unsupported Media Type', cause: 'The body format (Content-Type) is not supported here.', tip: 'JSON APIs: send application/json with a charset.' },
  { code: 416, name: 'Range Not Satisfiable', cause: 'The Range asks for bytes outside the resource size.', tip: 'Compare Content-Length with your offsets.' },
  { code: 417, name: 'Expectation Failed', cause: 'An Expect header cannot be met.', tip: 'Usually Expect: 100-continue stripped by a proxy.' },
  { code: 418, name: "I'm a teapot", cause: 'RFC 2324 April Fools joke; a few servers answer it for real.', tip: 'Easter egg — never build on it.' },
  { code: 421, name: 'Misdirected Request', cause: 'This connection cannot serve that Host (SNI / HTTP-2 routing).', tip: 'Retry on a fresh connection to the right host.' },
  { code: 422, name: 'Unprocessable Content', cause: 'Syntactically valid but semantically invalid (validation failure).', tip: 'The validation workhorse of JSON:API and Rails apps.' },
  { code: 423, name: 'Locked', cause: 'WebDAV: the resource is locked by someone else.', tip: 'Check the lock token before retrying.' },
  { code: 424, name: 'Failed Dependency', cause: 'WebDAV: an earlier request in the batch failed, so this one aborted.', tip: 'Fix the dependency, not this request.' },
  { code: 425, name: 'Too Early', cause: 'Server refuses possibly-replayed data (TLS 1.3 early data).', tip: 'Retry after the handshake finalizes.' },
  { code: 426, name: 'Upgrade Required', cause: 'The client must switch protocols (typically to TLS).', tip: 'Read the Upgrade header and comply.' },
  { code: 428, name: 'Precondition Required', cause: 'The server demands conditional requests to avoid lost updates.', tip: 'Send If-Match on writes to state-changing endpoints.' },
  { code: 429, name: 'Too Many Requests', cause: 'Rate limit or quota exceeded.', tip: 'Honor Retry-After; back off exponentially with jitter.' },
  { code: 431, name: 'Request Header Fields Too Large', cause: 'Headers exceed the limit — oversized cookies are the usual culprit.', tip: 'Clear cookies; shrink JWTs and custom headers.' },
  { code: 451, name: 'Unavailable For Legal Reasons', cause: 'Blocked by a legal demand: geo-blocks, court orders, DMCA.', tip: 'The body or Link header usually cites the policy.' },
  { code: 500, name: 'Internal Server Error', cause: 'Unhandled server exception — the generic "we broke it".', tip: 'Correlate server logs with the request timestamp.' },
  { code: 501, name: 'Not Implemented', cause: 'The server does not support that method or feature at all.', tip: 'Not transient — you need a different approach.' },
  { code: 502, name: 'Bad Gateway', cause: 'An upstream returned garbage to the gateway or proxy.', tip: 'The fault sits between proxy and origin; retry later.' },
  { code: 503, name: 'Service Unavailable', cause: 'Overloaded, or down for maintenance.', tip: 'Honor Retry-After; shed load, do not hammer.' },
  { code: 504, name: 'Gateway Timeout', cause: 'The upstream did not answer within the timeout.', tip: 'Unlike 502: nothing came back at all.' },
  { code: 505, name: 'HTTP Version Not Supported', cause: 'The server refuses this protocol version.', tip: 'Retry with HTTP/1.1.' },
  { code: 506, name: 'Variant Also Negotiates', cause: 'Transparent content negotiation is misconfigured.', tip: 'Server config error; extremely rare.' },
  { code: 507, name: 'Insufficient Storage', cause: 'WebDAV: the server cannot store the resource (disk full).', tip: 'Server-side capacity issue — not your payload.' },
  { code: 508, name: 'Loop Detected', cause: 'WebDAV: the operation hit an infinite loop.', tip: 'Look for redirect or binding cycles.' },
  { code: 510, name: 'Not Extended', cause: 'A required extension policy was not met.', tip: 'Experimental and near-extinct; see RFC 2774.' },
  { code: 511, name: 'Network Authentication Required', cause: 'A captive portal (hotel/airport Wi-Fi) wants a login first.', tip: 'The portal intercepted the request; log in via the body page.' },
]

const STATUS_CLASS: Record<string, string> = {
  '1': 'Informational', '2': 'Success', '3': 'Redirection', '4': 'Client error', '5': 'Server error',
}

export function HttpStatusCodeLookupClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(HttpStatusCodeLookupL10n, locale, key, fb)
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()

  const results = useMemo(() => {
    if (!query) return HTTP_STATUS_DB
    return HTTP_STATUS_DB.filter((r) =>
      String(r.code).includes(query)
      || r.name.toLowerCase().includes(query)
      || r.cause.toLowerCase().includes(query)
      || r.tip.toLowerCase().includes(query))
  }, [query])

  return (
    <div className="space-y-5">
      <input
        type="search" value={q} onChange={(e) => setQ(e.target.value)}
        placeholder={L('searchPlaceholder', 'Search code (404) or keyword (timeout, redirect)…')}
        aria-label={L('searchPlaceholder', 'Search status code or keyword')}
        className="w-full rounded-lg border p-3 shadow-sm outline-none transition focus:ring-2"
        style={txtVars}
      />
      <p className="text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
        {results.length} / {HTTP_STATUS_DB.length} · {L('coverageNote', 'All {n} IANA-registered status codes').replace('{n}', String(HTTP_STATUS_DB.length))}
      </p>
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))' }}>
              <th scope="col" className="px-4 py-2 font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('thCode', 'Code')}</th>
              <th scope="col" className="px-4 py-2 font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('thName', 'Name')}</th>
              <th scope="col" className="px-4 py-2 font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('thClass', 'Class')}</th>
              <th scope="col" className="px-4 py-2 font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('thCause', 'Typical cause')}</th>
              <th scope="col" className="px-4 py-2 font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('thTip', 'Troubleshooting')}</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.code} className="border-b last:border-b-0" style={{ borderColor: 'rgb(var(--border))' }}>
                <td className="px-4 py-2 font-mono text-xs font-bold" style={{ color: r.code < 400 ? 'var(--positive-text)' : r.code < 500 ? 'var(--warning-text)' : 'var(--negative-text)' }}>{r.code}</td>
                <td className="px-4 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text))' }}>{r.name}</td>
                <td className="px-4 py-2 text-xs" style={{ color: 'rgb(var(--text-muted))' }}>{STATUS_CLASS[String(r.code)[0]]}</td>
                <td className="px-4 py-2 text-xs" style={{ color: 'rgb(var(--text))' }}>{r.cause}</td>
                <td className="px-4 py-2 text-xs" style={{ color: 'rgb(var(--text-muted))' }}>{r.tip}</td>
              </tr>
            ))}
            {results.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-4 text-center text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>{L('noMatch', 'No matching status codes')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <CalculatorNote>{L('note', '🧭 The classic confusions: 401 is "who are you" and 403 is "I know you — no"; 307/308 preserve the method while 301/302 may not; 502 means garbage came back from upstream, 504 means nothing did. Codes outside this table (e.g. Cloudflare 52x or 599) are vendor extensions, not IANA-registered.')}</CalculatorNote>
    </div>
  )
}
