import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright-core'

const args = process.argv.slice(2)
const index = args.indexOf('--base')
const BASE = (index >= 0 ? args[index + 1] : 'http://127.0.0.1:3101').replace(/\/$/, '')
const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean).find((candidate) => fs.existsSync(candidate))
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true })
const context = await browser.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' })
await context.addInitScript(() => {
  localStorage.setItem('toolhub-cookie-consent', 'necessary')
  let token = 0
  window.turnstile = {
    render(element, options) {
      window.__turnstileOptions = options
      window.__turnstileLanguage = options.language
      element.dataset.rendered = 'true'
      options.callback(`browser-token-${++token}`)
      return 'contact-widget'
    },
    reset() {
      window.__turnstileOptions?.callback(`browser-token-${++token}`)
    },
    remove() {},
  }
})
const page = await context.newPage()
const requests = []
const pageErrors = []
let responseBehavior = { status: 200, body: { ok: true }, delay: 150 }
page.on('pageerror', (error) => pageErrors.push(error.message))
await page.route('**/api/contact', async (route) => {
  requests.push(route.request().postDataJSON())
  if (responseBehavior.delay) await new Promise((resolve) => setTimeout(resolve, responseBehavior.delay))
  await route.fulfill({
    status: responseBehavior.status,
    contentType: responseBehavior.contentType ?? 'application/json',
    body: typeof responseBehavior.body === 'string' ? responseBehavior.body : JSON.stringify(responseBehavior.body),
  })
})

async function fillRequired(message = 'This is a complete browser submission test.') {
  await page.locator('input[name="email"]').fill('reader@example.com')
  await page.locator('select[name="topic"]').selectOption('bug')
  await page.locator('textarea[name="message"]').fill(message)
}

try {
  await page.goto(`${BASE}/contact/`, { waitUntil: 'domcontentloaded' })
  await page.locator('[data-testid="contact-turnstile"][data-rendered="true"]').waitFor()
  await fillRequired()
  await page.locator('input[name="name"]').fill('Browser Tester')
  await page.locator('input[name="toolUrl"]').fill('https://toolhub.axtrivc.com/tools/bmi-calculator/')
  await page.getByRole('button', { name: 'Send feedback' }).click()
  // A second submit in the same render frame must be stopped by the ref lock.
  await page.locator('form').evaluate((form) => form.requestSubmit())
  await page.locator('form [role="status"]').waitFor()
  assert.equal(requests.length, 1)
  assert.equal(requests[0].turnstileToken, 'browser-token-1')
  assert.equal(requests[0].email, 'reader@example.com')
  assert.equal(requests[0].toolUrl, 'https://toolhub.axtrivc.com/tools/bmi-calculator/')
  assert.equal(await page.locator('textarea[name="message"]').inputValue(), '')
  assert.equal(await page.locator('input[name="email"]').inputValue(), '')
  console.log('✓ successful submission resets the form and deduplicates same-frame submits')

  responseBehavior = { status: 429, body: { ok: false, error: 'rate_limited' }, delay: 0 }
  const preservedMessage = 'Keep this message after a rate-limit response.'
  await fillRequired(preservedMessage)
  await page.getByRole('button', { name: 'Send feedback' }).click()
  await page.locator('form [role="alert"]').waitFor()
  assert.equal(await page.locator('textarea[name="message"]').inputValue(), preservedMessage)
  assert.equal(requests.length, 2)
  console.log('✓ 429 is announced and preserves the message')

  responseBehavior = { status: 200, body: 'not-json', contentType: 'text/plain', delay: 0 }
  await page.getByRole('button', { name: 'Send feedback' }).click()
  await page.waitForTimeout(250)
  assert.match(await page.locator('form [role="alert"]').innerText(), /try again|email/i)
  assert.equal(await page.locator('textarea[name="message"]').inputValue(), preservedMessage)
  assert.equal(requests.length, 3)
  console.log('✓ non-JSON success responses are treated as failures without data loss')

  await page.goto(`${BASE}/contact/?lang=es`, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => document.documentElement.lang === 'es' && window.__turnstileLanguage === 'es')
  assert.equal(await page.locator('form a[href^="/privacy/"]').getAttribute('href'), '/privacy/?lang=es')
  console.log('✓ Spanish locale updates Turnstile and the privacy link')

  assert.deepEqual(pageErrors, [])
  console.log('Contact browser checks passed; no real verification or mail requests were made.')
} finally {
  await browser.close()
}
