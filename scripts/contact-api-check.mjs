import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const source = readFileSync(new URL('../functions/api/contact.ts', import.meta.url), 'utf8')
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
})
const moduleUnderTest = { exports: {} }
new Function('exports', 'module', outputText)(moduleUnderTest.exports, moduleUnderTest)
const { onRequest, isAllowedServiceEndpoint } = moduleUnderTest.exports

const ORIGIN = 'https://toolhub.axtrivc.com'
const ENDPOINT = `${ORIGIN}/api/contact`
const TURNSTILE_URL = 'https://challenges.cloudflare.com/turnstile/siteverify'
const RESEND_URL = 'https://api.resend.com/emails'
const IP = '192.0.2.10'

function createDb() {
  const rows = new Map()
  const bindings = []
  return {
    rows,
    bindings,
    prepare(sql) {
      let values = []
      return {
        bind(...next) {
          values = next
          bindings.push(next)
          return this
        },
        async run() {
          if (sql.startsWith('DELETE FROM contact_rate_limits')) {
            for (const [key, row] of rows) if (row.window_start < values[0]) rows.delete(key)
          }
          return { success: true }
        },
        async first(column) {
          assert.match(sql, /INSERT INTO contact_rate_limits/)
          const [key, windowStart] = values
          const count = (rows.get(key)?.count ?? 0) + 1
          const row = { key, window_start: windowStart, count }
          rows.set(key, row)
          return column ? row[column] : row
        },
      }
    },
  }
}

function envWith(db) {
  return {
    DB: db,
    CONTACT_MAIL_PROVIDER: 'resend',
    CONTACT_MAIL_API_KEY: 'resend-test-key',
    CONTACT_MAIL_FROM: 'ToolHub <noreply@example.com>',
    CONTACT_MAIL_TO: 'contact@example.com',
    TURNSTILE_SECRET_KEY: 'turnstile-test-secret',
    CONTACT_RATE_LIMIT_SECRET: 'rate-limit-secret-with-at-least-32-characters',
  }
}

function validBody() {
  return {
    name: 'Test User',
    email: 'reader@example.com',
    topic: 'bug',
    toolUrl: 'https://toolhub.axtrivc.com/tools/bmi-calculator/',
    message: 'This is a sufficiently detailed feedback message.',
    website: '',
    locale: 'en',
    turnstileToken: 'valid-turnstile-token',
  }
}

function requestWith(body = validBody(), options = {}) {
  const method = options.method ?? 'POST'
  return new Request(options.url ?? ENDPOINT, {
    method,
    headers: {
      'content-type': 'application/json',
      origin: ORIGIN,
      'cf-connecting-ip': IP,
      ...options.headers,
    },
    body: method === 'GET' || method === 'HEAD'
      ? undefined
      : options.rawBody ?? (typeof body === 'string' ? body : JSON.stringify(body)),
  })
}

let calls = []
let behavior = {}
globalThis.fetch = async (input, init = {}) => {
  const url = String(input)
  calls.push({ url, init })
  if (behavior.throwOn === url) throw new DOMException('Aborted', 'AbortError')
  if (url === TURNSTILE_URL) {
    return new Response(JSON.stringify(behavior.turnstile ?? {
      success: true,
      hostname: 'toolhub.axtrivc.com',
      action: 'contact',
    }), { status: behavior.turnstileStatus ?? 200, headers: { 'content-type': 'application/json' } })
  }
  if (url === RESEND_URL) return new Response(null, { status: behavior.mailStatus ?? 200 })
  throw new Error(`Unexpected external request: ${url}`)
}

async function run(name, test) {
  calls = []
  behavior = {}
  await test()
  console.log(`✓ ${name}`)
}

await run('fixed endpoint allowlist rejects local, private, reserved and alternate hosts', () => {
  assert.equal(isAllowedServiceEndpoint(RESEND_URL, 'api.resend.com'), true)
  for (const url of [
    'http://api.resend.com/emails',
    'https://localhost/emails',
    'https://127.0.0.1/emails',
    'https://10.0.0.1/emails',
    'https://192.168.1.1/emails',
    'https://[::1]/emails',
    'https://example.com/emails',
  ]) assert.equal(isAllowedServiceEndpoint(url, 'api.resend.com'), false, url)
})

await run('valid request verifies once and sends fixed plain-text Resend payload', async () => {
  const db = createDb()
  const response = await onRequest({ request: requestWith(), env: envWith(db) })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true })
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(calls.length, 2)
  const mail = calls.find((call) => call.url === RESEND_URL)
  const payload = JSON.parse(String(mail.init.body))
  assert.equal(payload.from, 'ToolHub <noreply@example.com>')
  assert.deepEqual(payload.to, ['contact@example.com'])
  assert.equal(payload.reply_to, 'reader@example.com')
  assert.equal(payload.subject, '[ToolHub] Bug report')
  assert.match(payload.text, /sufficiently detailed feedback/)
  assert.equal('html' in payload, false)
  assert.equal(JSON.stringify(db.bindings).includes(IP), false)
  assert.equal(JSON.stringify(db.bindings).includes('reader@example.com'), false)
  assert.equal(JSON.stringify(db.bindings).includes('sufficiently detailed'), false)
})

await run('non-POST and non-JSON requests are rejected without external calls', async () => {
  const getResponse = await onRequest({ request: requestWith(validBody(), { method: 'GET' }), env: envWith(createDb()) })
  assert.equal(getResponse.status, 405)
  const wrongType = await onRequest({
    request: requestWith(validBody(), { headers: { 'content-type': 'text/plain' } }),
    env: envWith(createDb()),
  })
  assert.equal(wrongType.status, 415)
  assert.equal(calls.length, 0)
})

await run('invalid JSON, oversized bodies and cross-site origins are rejected', async () => {
  const invalid = await onRequest({ request: requestWith('{bad json'), env: envWith(createDb()) })
  assert.equal(invalid.status, 400)
  const oversized = await onRequest({ request: requestWith('x'.repeat(17 * 1024)), env: envWith(createDb()) })
  assert.equal(oversized.status, 413)
  const crossSite = await onRequest({
    request: requestWith(validBody(), { headers: { origin: 'https://attacker.example' } }),
    env: envWith(createDb()),
  })
  assert.equal(crossSite.status, 403)
  assert.equal(calls.length, 0)
})

await run('invalid email, topic, tool URL and message lengths are rejected', async () => {
  for (const patch of [
    { email: 'not-an-email' },
    { topic: 'unexpected' },
    { toolUrl: 'file:///etc/passwd' },
    { toolUrl: 'https://user:pass@example.com/path' },
    { message: 'short' },
    { message: 'x'.repeat(5001) },
  ]) {
    const response = await onRequest({ request: requestWith({ ...validBody(), ...patch }), env: envWith(createDb()) })
    assert.equal(response.status, 400)
  }
  assert.equal(calls.length, 0)
})

await run('honeypot returns generic success without verification or email', async () => {
  const response = await onRequest({
    request: requestWith({ ...validBody(), website: 'spam.example' }),
    env: envWith(createDb()),
  })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true })
  assert.equal(calls.length, 0)
})

await run('missing server configuration returns 503 without external calls', async () => {
  const response = await onRequest({ request: requestWith(), env: {} })
  assert.equal(response.status, 503)
  assert.equal(calls.length, 0)
})

await run('Turnstile failure, hostname and action mismatches block delivery', async () => {
  for (const turnstile of [
    { success: false, hostname: 'toolhub.axtrivc.com', action: 'contact' },
    { success: true, hostname: 'other.example', action: 'contact' },
    { success: true, hostname: 'toolhub.axtrivc.com', action: 'other' },
  ]) {
    behavior = { turnstile }
    const response = await onRequest({ request: requestWith(), env: envWith(createDb()) })
    assert.equal(response.status, 403)
    assert.equal(calls.some((call) => call.url === RESEND_URL), false)
  }
})

await run('Turnstile and mail provider failures never report success', async () => {
  behavior = { throwOn: TURNSTILE_URL }
  const verificationTimeout = await onRequest({ request: requestWith(), env: envWith(createDb()) })
  assert.equal(verificationTimeout.status, 503)

  calls = []
  behavior = { mailStatus: 500 }
  const mailFailure = await onRequest({ request: requestWith(), env: envWith(createDb()) })
  assert.equal(mailFailure.status, 502)
  assert.equal(JSON.stringify(await mailFailure.json()).includes('resend-test-key'), false)

  calls = []
  behavior = { throwOn: RESEND_URL }
  const mailTimeout = await onRequest({ request: requestWith(), env: envWith(createDb()) })
  assert.equal(mailTimeout.status, 502)
})

await run('sixth request in one hour is rate limited with Retry-After', async () => {
  const db = createDb()
  const env = envWith(db)
  for (let index = 0; index < 5; index++) {
    const response = await onRequest({ request: requestWith(), env })
    assert.equal(response.status, 200)
  }
  const limited = await onRequest({ request: requestWith(), env })
  assert.equal(limited.status, 429)
  assert.ok(Number(limited.headers.get('retry-after')) >= 1)
  assert.equal(calls.filter((call) => call.url === RESEND_URL).length, 5)
})

console.log('Contact API checks passed.')
