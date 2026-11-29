/** Contact delivery: Cloudflare Pages Function + Turnstile + D1 + Resend. */

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement
  first<T = unknown>(col?: string): Promise<T | null>
  run(): Promise<unknown>
}
interface D1Database {
  prepare(query: string): D1PreparedStatement
}
interface ContactEnv {
  DB?: D1Database
  CONTACT_MAIL_PROVIDER?: string
  CONTACT_MAIL_API_KEY?: string
  CONTACT_MAIL_FROM?: string
  CONTACT_MAIL_TO?: string
  TURNSTILE_SECRET_KEY?: string
  CONTACT_RATE_LIMIT_SECRET?: string
}
interface ContactContext {
  request: Request
  env: ContactEnv
}

const MAX_BODY_BYTES = 16 * 1024
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000
const RATE_LIMIT_MAX = 5
const SERVICE_TIMEOUT_MS = 8_000
const RESEND_ENDPOINT = 'https://api.resend.com/emails'
const TURNSTILE_ENDPOINT = 'https://challenges.cloudflare.com/turnstile/siteverify'
const TOPICS = ['bug', 'tool-request', 'feedback', 'business', 'other'] as const
const SUBJECTS: Record<(typeof TOPICS)[number], string> = {
  bug: 'Bug report',
  'tool-request': 'Tool request',
  feedback: 'Feedback',
  business: 'Business inquiry',
  other: 'Contact form message',
}

interface ContactInput {
  name: string
  email: string
  topic: (typeof TOPICS)[number]
  toolUrl: string
  message: string
  locale: 'en' | 'es' | 'de'
  turnstileToken: string
}

let schemaReady = false

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
  })
}

/** Fixed public DNS names only: IP literals, local/private/reserved hosts and overrides are rejected. */
export function isAllowedServiceEndpoint(value: string, expectedHostname: string): boolean {
  try {
    const url = new URL(value)
    const hostname = url.hostname.toLowerCase().replace(/\.$/, '')
    const isIpLiteral = /^\d+\.\d+\.\d+\.\d+$/.test(hostname) || hostname.includes(':')
    const isLocalName = hostname === 'localhost' || hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') || hostname.endsWith('.internal')
    return url.protocol === 'https:' && hostname === expectedHostname &&
      !isIpLiteral && !isLocalName && !url.username && !url.password && !url.port
  } catch {
    return false
  }
}

async function fetchService(url: string, expectedHostname: string, init: RequestInit) {
  if (!isAllowedServiceEndpoint(url, expectedHostname)) throw new Error('service endpoint rejected')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), SERVICE_TIMEOUT_MS)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

function isSameOrigin(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const source = new URL(origin)
    const target = new URL(request.url)
    return source.protocol === target.protocol && source.host === target.host
  } catch {
    return false
  }
}

function validToolUrl(value: string): boolean {
  if (!value) return true
  if (value.length > 500 || /[\r\n]/.test(value)) return false
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password
  } catch {
    return false
  }
}

function validateInput(body: Record<string, unknown>): ContactInput | null {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const topic = body.topic
  const toolUrl = typeof body.toolUrl === 'string' ? body.toolUrl.trim() : ''
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const locale = body.locale ?? 'en'
  const turnstileToken = body.turnstileToken

  if (name.length > 80 || /[\r\n]/.test(name)) return null
  if (email.length > 254 || /[\r\n]/.test(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  if (typeof topic !== 'string' || !TOPICS.includes(topic as (typeof TOPICS)[number])) return null
  if (!validToolUrl(toolUrl)) return null
  if (message.length < 10 || message.length > 5000) return null
  if (locale !== 'en' && locale !== 'es' && locale !== 'de') return null
  if (typeof turnstileToken !== 'string' || turnstileToken.length === 0 || turnstileToken.length > 4096) return null

  return {
    name,
    email,
    topic: topic as (typeof TOPICS)[number],
    toolUrl,
    message,
    locale,
    turnstileToken,
  }
}

async function ensureSchema(db: D1Database) {
  if (schemaReady) return
  await db.prepare(
    'CREATE TABLE IF NOT EXISTS contact_rate_limits (key TEXT PRIMARY KEY, window_start INTEGER NOT NULL, count INTEGER NOT NULL)',
  ).run()
  await db.prepare(
    'CREATE INDEX IF NOT EXISTS idx_contact_rate_limits_window ON contact_rate_limits(window_start)',
  ).run()
  schemaReady = true
}

async function hashRateLimitKey(secret: string, ip: string, windowStart: number) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${secret}|${ip}|${windowStart}`),
  )
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function consumeRateLimit(db: D1Database, secret: string, ip: string, now: number) {
  const windowStart = Math.floor(now / RATE_LIMIT_WINDOW_MS)
  const key = await hashRateLimitKey(secret, ip, windowStart)
  const count = await db.prepare(
    `INSERT INTO contact_rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
     ON CONFLICT(key) DO UPDATE SET count = contact_rate_limits.count + 1
     RETURNING count`,
  ).bind(key, windowStart).first<number>('count')
  const retryAfter = Math.max(1, Math.ceil(((windowStart + 1) * RATE_LIMIT_WINDOW_MS - now) / 1000))

  if (Math.random() < 0.02) {
    await db.prepare('DELETE FROM contact_rate_limits WHERE window_start < ?1')
      .bind(windowStart - 2).run().catch(() => {})
  }
  return { allowed: (count ?? RATE_LIMIT_MAX + 1) <= RATE_LIMIT_MAX, retryAfter }
}

async function verifyTurnstile(request: Request, secret: string, token: string) {
  const params = new URLSearchParams({ secret, response: token })
  const response = await fetchService(TURNSTILE_ENDPOINT, 'challenges.cloudflare.com', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  })
  if (!response.ok) return false
  const result = await response.json() as { success?: boolean; hostname?: string; action?: string }
  return result.success === true && result.hostname === new URL(request.url).hostname && result.action === 'contact'
}

function validMailboxConfiguration(env: ContactEnv) {
  return env.CONTACT_MAIL_PROVIDER === 'resend' && Boolean(
    env.DB && env.CONTACT_MAIL_API_KEY && env.CONTACT_MAIL_FROM && env.CONTACT_MAIL_TO &&
    env.TURNSTILE_SECRET_KEY && env.CONTACT_RATE_LIMIT_SECRET &&
    env.CONTACT_RATE_LIMIT_SECRET.length >= 16 &&
    !/[\r\n]/.test(`${env.CONTACT_MAIL_FROM}${env.CONTACT_MAIL_TO}`),
  )
}

export const onRequest = async ({ request, env }: ContactContext): Promise<Response> => {
  if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405, { allow: 'POST' })
  if (!isSameOrigin(request)) return json({ ok: false, error: 'forbidden' }, 403)
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return json({ ok: false, error: 'unsupported_media_type' }, 415)
  }
  const declaredLength = Number(request.headers.get('content-length') ?? 0)
  if (declaredLength > MAX_BODY_BYTES) return json({ ok: false, error: 'body_too_large' }, 413)

  let body: Record<string, unknown>
  try {
    const text = await request.text()
    if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
      return json({ ok: false, error: 'body_too_large' }, 413)
    }
    const parsed = JSON.parse(text) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid body')
    body = parsed as Record<string, unknown>
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400)
  }

  // A filled honeypot gets a generic success but never reaches a third-party service.
  if (typeof body.website === 'string' && body.website.trim()) return json({ ok: true })
  const input = validateInput(body)
  if (!input) return json({ ok: false, error: 'invalid_request' }, 400)
  if (!validMailboxConfiguration(env)) return json({ ok: false, error: 'unavailable' }, 503)

  try {
    await ensureSchema(env.DB!)
    let verified = false
    try {
      verified = await verifyTurnstile(request, env.TURNSTILE_SECRET_KEY!, input.turnstileToken)
    } catch {
      return json({ ok: false, error: 'verification_unavailable' }, 503)
    }
    if (!verified) return json({ ok: false, error: 'verification_failed' }, 403)

    const ip = request.headers.get('cf-connecting-ip')?.slice(0, 200) || 'unknown'
    const limit = await consumeRateLimit(env.DB!, env.CONTACT_RATE_LIMIT_SECRET!, ip, Date.now())
    if (!limit.allowed) {
      return json({ ok: false, error: 'rate_limited' }, 429, { 'retry-after': String(limit.retryAfter) })
    }

    const text = [
      `Name: ${input.name || '—'}`,
      `Reply email: ${input.email}`,
      `Topic: ${input.topic}`,
      `Locale: ${input.locale}`,
      `Tool URL: ${input.toolUrl || '—'}`,
      '',
      input.message,
    ].join('\n')

    const delivered = await fetchService(RESEND_ENDPOINT, 'api.resend.com', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.CONTACT_MAIL_API_KEY}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from: env.CONTACT_MAIL_FROM,
        to: [env.CONTACT_MAIL_TO],
        reply_to: input.email,
        subject: `[ToolHub] ${SUBJECTS[input.topic]}`,
        text,
      }),
    }).catch(() => null)
    if (!delivered?.ok) return json({ ok: false, error: 'delivery_failed' }, 502)
    return json({ ok: true })
  } catch (error) {
    // Do not log request fields, provider bodies, Authorization headers or raw IP addresses.
    console.error('[api/contact]', error instanceof Error ? error.name : 'unknown_error')
    return json({ ok: false, error: 'internal_error' }, 500)
  }
}
