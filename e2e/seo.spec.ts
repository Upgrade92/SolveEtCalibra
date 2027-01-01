import { test, expect } from '@playwright/test'

const app = 'https://upgrade92.github.io/SolveEtCalibra/'
const preview = 'share/solve-et-calibra.png'

test('SEO.01 · crawlers see the app, its single sitemap entry and the actual preview without JavaScript', async ({
  browser,
  baseURL,
  request,
}) => {
  const ctx = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
    serviceWorkers: 'block',
  })
  try {
    const page = await ctx.newPage()
    const external: string[] = []
    page.on('request', (req) => {
      if (!req.url().startsWith(baseURL!)) external.push(req.url())
    })
    const map = await request.get('./sitemap.xml')
    expect(map.ok()).toBe(true)
    expect(map.headers()['content-type']).toContain('xml')
    expect([...(await map.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual([app])
    await page.goto('./')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('SolveEtCalibra')
    await expect(page.locator('main')).toContainText('A2L-Kalibrierdaten')
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', app)
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', app)
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      app + preview,
    )
    expect(await page.content()).not.toContain('portfolio/')
    const data = await page.locator('script[type="application/ld+json"]').textContent()
    expect(JSON.parse(data!)).toMatchObject({
      '@type': 'WebApplication',
      url: app,
      inLanguage: ['de', 'en'],
    })
    const pic = await request.get('./' + preview)
    expect(pic.headers()['content-type']).toContain('image/png')
    const bytes = await pic.body()
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630])
    expect(external).toEqual([])
  } finally {
    await ctx.close()
  }
})

test('SEO.01 · retired pages and their assets are absent from the static build and offline manifest', async ({
  request,
}) => {
  for (const path of [
    'portfolio/',
    'portfolio/en/',
    'portfolio/index.html',
    'portfolio/en/index.html',
    'share/solve-et-calibra-de.png',
    'share/solve-et-calibra-en.png',
  ]) {
    const response = await request.get('./' + path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(404)
  }
  const worker = await request.get('./sw.js')
  expect(worker.ok()).toBe(true)
  expect(await worker.text()).not.toContain('portfolio/')
})

test('SEO.01 · both languages use the same canonical URL and three footer links', async ({
  page,
}) => {
  await page.goto('./?lang=de')
  for (const [locale, source, thirdParty] of [
    ['de', 'Quellcode', 'Drittanbieter'],
    ['en', 'Source code', 'Third-party notices'],
  ] as const) {
    if (locale === 'en') await page.getByRole('button', { name: 'EN', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', locale)
    await expect(page.locator('footer.source-links a')).toHaveText([source, 'AGPL-3.0', thirdParty])
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', app)
    await expect(page.locator('[href*="portfolio/"]')).toHaveCount(0)
  }
})

test('SEO.01 · offline navigation distinguishes the app, XML and preview image', async ({
  context,
  page,
}) => {
  await page.goto('./?lang=de')
  await expect(page.getByRole('button', { name: 'Kalibrierung öffnen' })).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  const fresh = await context.newPage()
  await fresh.goto('./?lang=en')
  await expect(fresh.locator('h1')).toHaveText('Workspace')
  const map = await fresh.goto('./sitemap.xml')
  expect(map?.headers()['content-type']).toContain('xml')
  expect(await map?.text()).toContain('<loc>' + app + '</loc>')
  const pic = await fresh.goto('./' + preview)
  expect(pic?.headers()['content-type']).toContain('image/png')
})
