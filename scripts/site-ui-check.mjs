import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const args = process.argv.slice(2)
const baseIndex = args.indexOf('--base')
const BASE = (baseIndex >= 0 ? args[baseIndex + 1] : 'http://127.0.0.1:3100').replace(/\/$/, '')
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SHOTS = path.join(ROOT, '.tmp-ui-check')
fs.mkdirSync(SHOTS, { recursive: true })
const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean).find((candidate) => fs.existsSync(candidate))
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true })
const pageErrors = []

async function makePage({ width = 1440, height = 900, theme = 'light', consent = 'necessary' } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: theme,
    reducedMotion: 'reduce',
    locale: 'en-US',
  })
  await context.addInitScript(({ theme, consent }) => {
    localStorage.setItem('app-theme', theme)
    localStorage.setItem('app-locale', 'en')
    if (consent) localStorage.setItem('toolhub-cookie-consent', consent)
    else localStorage.removeItem('toolhub-cookie-consent')
  }, { theme, consent })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  page.on('pageerror', (error) => pageErrors.push(error.message))
  return { context, page }
}

async function go(page, route = '/') {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(250)
}

async function run(name, test) {
  await test()
  console.log(`✓ ${name}`)
}

try {
  await run('responsive grids, Hero sample and consent never overlap the scrollport', async () => {
    for (const width of [390, 768, 1024, 1440]) {
      const { context, page } = await makePage({ width, consent: null })
      await go(page)
      await page.locator('.cookie-consent').waitFor()
      await page.waitForTimeout(300)
      const layout = await page.evaluate(() => {
        const cookie = document.querySelector('.cookie-consent').getBoundingClientRect()
        const pane = document.getElementById('site-scrollport')
        const paneRect = pane.getBoundingClientRect()
        const hub = document.querySelector('#all-tools > div.grid')
        const popular = document.querySelector('nav[aria-label="Popular Tools"] > div.grid')
        const sitemap = document.querySelector('nav[aria-label="Browse Tools by Category"] > div.grid')
        const coverage = (grid) => {
          if (!grid) return null
          const children = [...grid.children]
          const last = children.at(-1)?.getBoundingClientRect()
          const rect = grid.getBoundingClientRect()
          return { count: children.length, filled: Math.abs(last.right - rect.right) < 2 }
        }
        return {
          cookieSeparated: paneRect.bottom <= cookie.top + 1,
          paneOverflow: getComputedStyle(pane).overflowY,
          noHorizontalOverflow: document.documentElement.scrollWidth <= innerWidth + 1,
          hub: coverage(hub),
          popular: coverage(popular),
          sitemap: coverage(sitemap),
          footerItems: document.querySelectorAll('footer h3').length,
          heroLabel: document.querySelector('pre')?.previousElementSibling?.querySelector('.font-mono')?.textContent,
          heroSample: document.querySelector('pre code')?.textContent,
        }
      })
      assert.equal(layout.cookieSeparated, true, `cookie at ${width}`)
      assert.equal(layout.paneOverflow, 'auto', `scrollport at ${width}`)
      assert.equal(layout.noHorizontalOverflow, true, `overflow at ${width}`)
      assert.deepEqual(layout.hub, { count: 8, filled: true }, `hub grid at ${width}`)
      assert.deepEqual(layout.popular, { count: 2, filled: true }, `popular grid at ${width}`)
      assert.equal(layout.sitemap.filled, true, `sitemap grid at ${width}`)
      assert.equal(layout.footerItems, 18, `footer items at ${width}`)
      assert.equal(layout.heroLabel, 'loan-calculator')
      assert.match(layout.heroSample, /"tool":\s*"loan-calculator"/)
      await page.screenshot({ path: path.join(SHOTS, `home-${width}.png`), fullPage: false })
      if (width === 390 || width === 1440) {
        await page.locator('#all-tools').scrollIntoViewIfNeeded()
        await page.waitForTimeout(200)
        await page.screenshot({ path: path.join(SHOTS, `all-tools-${width}.png`), fullPage: false })
      }
      await context.close()
    }
  })

  await run('home combobox selects tools with arrows and preserves Enter-to-results', async () => {
    const { context, page } = await makePage()
    await go(page)
    const input = page.getByRole('combobox', { name: 'Search tools' })
    await input.fill('bmi')
    await page.getByRole('option').first().waitFor()
    await input.press('ArrowDown')
    const activeId = await input.getAttribute('aria-activedescendant')
    assert.ok(activeId)
    const href = await page.locator(`#${activeId}`).getAttribute('href')
    await input.press('Enter')
    await page.waitForURL((url) => url.pathname.endsWith(href.split('?')[0].replace(/\/$/, '') + '/'))
    assert.ok(href.includes('/tools/'))

    await go(page)
    const search = page.getByRole('combobox', { name: 'Search tools' })
    await search.fill('loan')
    await page.getByRole('option').first().waitFor()
    await search.press('Enter')
    await page.waitForTimeout(700)
    assert.equal(new URL(page.url()).pathname, '/')
    const position = await page.evaluate(() => ({
      target: document.getElementById('all-tools').getBoundingClientRect().top,
      header: document.querySelector('header[data-embed-hide]').getBoundingClientRect().height,
    }))
    assert.ok(Math.abs(position.target - position.header - 16) < 8, JSON.stringify(position))
    await context.close()
  })

  await run('locale links, hub URLs and tool breadcrumbs retain es/de', async () => {
    const { context, page } = await makePage()
    await go(page, '/?q=loan&lang=es')
    await page.waitForFunction(() => document.documentElement.lang === 'es')
    assert.equal(await page.locator('header a[href^="/blog/"]').first().getAttribute('href'), '/blog/?lang=es')
    await page.locator('#all-tools nav a[href*="hub-finance"]').click()
    await page.waitForFunction(() => location.hash === '#hub-finance')
    let url = new URL(page.url())
    assert.equal(url.searchParams.get('lang'), 'es')
    assert.equal(url.searchParams.get('q'), 'loan')
    await page.locator('#all-tools nav button').first().click()
    url = new URL(page.url())
    assert.equal(url.hash, '#all-tools')
    assert.equal(url.searchParams.get('lang'), 'es')
    assert.equal(url.searchParams.get('q'), 'loan')

    await go(page, '/tools/bmi-calculator/?lang=de')
    await page.waitForFunction(() => document.documentElement.lang === 'de')
    const crumbs = page.locator('.tool-page nav[aria-label="Breadcrumb"]')
    assert.equal(await crumbs.locator('a').nth(0).getAttribute('href'), '/?lang=de')
    assert.equal(await crumbs.locator('a').nth(1).getAttribute('href'), '/tools/?lang=de')
    assert.equal(await crumbs.locator('[aria-current="page"]').count(), 1)
    await context.close()
  })

  await run('static-page breadcrumbs stay below the header on direct and SPA navigation', async () => {
    const { context, page } = await makePage({ width: 390, consent: null })
    for (const route of ['/blog/', '/about/', '/contact/', '/privacy/']) {
      await go(page, route)
      await page.locator('.cookie-consent').waitFor()
      const rect = await page.evaluate(() => ({
        headerBottom: document.querySelector('header[data-embed-hide]').getBoundingClientRect().bottom,
        crumbTop: document.querySelector('nav[aria-label="Breadcrumb"]').getBoundingClientRect().top,
      }))
      assert.ok(rect.crumbTop >= rect.headerBottom, `${route}: ${JSON.stringify(rect)}`)
    }
    await go(page)
    await page.locator('.cookie-consent').waitFor()
    await page.evaluate(() => {
      const pane = document.getElementById('site-scrollport')
      if (pane && getComputedStyle(pane).overflowY === 'auto') pane.scrollTop = pane.scrollHeight
      else window.scrollTo(0, document.body.scrollHeight)
    })
    await page.locator('footer a[href="/about/"]').first().click()
    await page.waitForURL('**/about/')
    await page.waitForTimeout(350)
    const spaRect = await page.evaluate(() => ({
      headerBottom: document.querySelector('header[data-embed-hide]').getBoundingClientRect().bottom,
      crumbTop: document.querySelector('nav[aria-label="Breadcrumb"]').getBoundingClientRect().top,
    }))
    assert.ok(spaRect.crumbTop >= spaRect.headerBottom, JSON.stringify(spaRect))
    await context.close()
  })

  await run('card Save stays visible, avoids navigation and syncs with tool Save', async () => {
    const { context, page } = await makePage()
    await go(page)
    const button = page.locator('#all-tools > div.grid li button[aria-pressed]').first()
    const href = await button.evaluate((el) => el.closest('li').querySelector('a').getAttribute('href'))
    assert.equal(await button.evaluate((el) => getComputedStyle(el).opacity), '1')
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    assert.equal(new URL(page.url()).pathname, '/')
    await go(page, href)
    const saved = page.locator('.tool-page header[data-embed-hide] button[aria-pressed]')
    await page.waitForFunction(() => document.querySelector('.tool-page header[data-embed-hide] button[aria-pressed]')?.getAttribute('aria-pressed') === 'true')
    assert.equal(await saved.getAttribute('aria-pressed'), 'true')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.querySelector('.tool-page header[data-embed-hide] button[aria-pressed]')?.getAttribute('aria-pressed') === 'true')
    assert.equal(await saved.getAttribute('aria-pressed'), 'true')
    await context.close()
  })

  await run('BMI presets, separated value and zone colors are correct in Spanish', async () => {
    const { context, page } = await makePage()
    await go(page, '/tools/bmi-calculator/?lang=es')
    await page.waitForFunction(() => document.documentElement.lang === 'es')
    assert.match(await page.locator('body').innerText(), /178 cm/)
    assert.match(await page.locator('body').innerText(), /77 kg/)
    await page.locator('button').filter({ hasText: /Imperial/ }).first().click()
    assert.match(await page.locator('body').innerText(), /170 lb/)
    await page.locator('button').filter({ hasText: /cm \/ kg/ }).first().click()
    assert.match(await page.locator('body').innerText(), /165 cm/)
    assert.equal(await page.locator('svg .chart-number').count(), 0)
    assert.match(await page.locator('.chart-number').first().innerText(), /\d+\.\d/)
    const colors = await page.evaluate(() => {
      const root = document.querySelector('.chart-needle')?.closest('.flex.flex-col.items-center')
      const dots = [...(root?.querySelectorAll('.mt-3 > span > span:first-child') ?? [])]
        .map((el) => getComputedStyle(el).backgroundColor)
      return [dots[0], dots[3]]
    })
    assert.notEqual(colors[0], colors[1])
    await go(page, '/tools/secret-key-generator/')
    assert.ok(await page.locator('svg .chart-number').count() > 0, 'default Gauge keeps inside value')
    await context.close()
  })

  await run('JSON Repair has one copy action and Loan has one formula in all locales', async () => {
    const { context, page } = await makePage()
    await go(page, '/tools/json-repair/')
    await page.locator('[data-code-output]').waitFor()
    const copyActions = await page.locator('[role="status"] button').allTextContents()
    assert.equal(copyActions.filter((label) => /copy/i.test(label)).length, 1)
    for (const locale of ['en', 'es', 'de']) {
      await go(page, `/tools/loan-calculator/${locale === 'en' ? '' : `?lang=${locale}`}`)
      if (locale !== 'en') await page.waitForFunction((lang) => document.documentElement.lang === lang, locale)
      assert.equal(await page.locator('pre').filter({ hasText: 'M = P ×' }).count(), 1)
      assert.equal(await page.locator('.tool-formula li').filter({ hasText: /^(M|P|r|n) =/ }).count(), 4)
    }
    await context.close()
  })

  await run('Scratchpad disabled actions stay readable in dark mode', async () => {
    const { context, page } = await makePage({ theme: 'dark' })
    await go(page)
    await page.locator('section[aria-label="Quick Access"] > button[aria-expanded]').click()
    const button = page.locator('button').filter({ hasText: 'FORMAT JSON' }).first()
    const state = await button.evaluate((el) => {
      const style = getComputedStyle(el)
      const channels = (value) => value.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? [0, 0, 0]
      const luminance = (rgb) => {
        const values = rgb.map((channel) => {
          const c = channel / 255
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        })
        return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722
      }
      const text = luminance(channels(style.color))
      const background = luminance(channels(style.backgroundColor))
      return {
        disabled: el.disabled,
        opacity: style.opacity,
        contrast: (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05),
      }
    })
    assert.equal(state.disabled, true)
    assert.equal(state.opacity, '1')
    assert.ok(state.contrast >= 3, JSON.stringify(state))
    await context.close()
  })

  await run('Contact validates locally and keeps a mailto fallback without configured keys', async () => {
    const { context, page } = await makePage()
    let contactRequests = 0
    await page.route('**/api/contact', (route) => {
      contactRequests += 1
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' })
    })
    await go(page, '/contact/')
    await page.waitForTimeout(1_000)
    await page.locator('input[name="email"]').fill('reader@example.com')
    await page.locator('select[name="topic"]').selectOption('bug')
    await page.locator('textarea[name="message"]').fill('This is a detailed browser validation test.')
    await page.getByRole('button', { name: 'Send feedback' }).click()
    await page.locator('form [role="alert"]').waitFor()
    assert.match(await page.locator('form [role="alert"]').innerText(), /verification|Turnstile|unavailable/i)
    assert.match(await page.locator('a[href^="mailto:"]').last().getAttribute('href'), /^mailto:contact@axtrivc\.com/)
    assert.equal(contactRequests, 0)
    await context.close()
  })

  assert.deepEqual(pageErrors, [], `page errors: ${pageErrors.join('\n')}`)
  console.log('All browser acceptance checks passed.')
} finally {
  await browser.close()
}
