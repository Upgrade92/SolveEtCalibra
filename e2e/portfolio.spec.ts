import { test, expect } from '@playwright/test'
import axe from 'axe-core'

const languages = [
  {
    locale: 'de',
    path: 'portfolio/',
    title: 'Zweimal 300 Nm.',
    open: 'Live-Demo starten',
    about: 'Über das Projekt',
  },
  {
    locale: 'en',
    path: 'portfolio/en/',
    title: '300 Nm twice.',
    open: 'Try the live demo',
    about: 'About this project',
  },
]
const site = 'https://upgrade92.github.io/SolveEtCalibra/'

test('SEO.01 · HTML, sitemap and both social previews are available without JavaScript', async ({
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
    const xml = await map.text()
    expect(map.headers()['content-type']).toContain('xml')
    expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual([
      site,
      site + 'portfolio/',
      site + 'portfolio/en/',
    ])
    await page.goto('./')
    await expect(page.getByRole('link', { name: 'Projekt und Arbeitsprobe' })).toHaveAttribute(
      'href',
      './portfolio/',
    )
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', site)
    for (const { locale, path, title } of languages) {
      await page.goto('./' + path + '?utm_source=cv')
      await expect(page.locator('html')).toHaveAttribute('lang', locale)
      await expect(page.getByRole('link', { name: 'Christoph Zach', exact: true })).toHaveAttribute(
        'href',
        'https://upgrade92.github.io/CV/',
      )
      await expect(page.getByRole('heading', { level: 1 })).toContainText(title)
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', site + path)
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', site + path)
      const image = 'share/solve-et-calibra-' + locale + '.png'
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        'content',
        site + image,
      )
      const pic = await request.get('./' + image)
      expect(pic.headers()['content-type']).toContain('image/png')
      const bytes = await pic.body()
      expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630])
      const data = await page.locator('script[type="application/ld+json"]').textContent()
      expect(JSON.parse(data!)).toMatchObject({ url: site + path, inLanguage: locale })
      await expect(page.locator('script[src]')).toHaveCount(0)
      await expect(
        page.getByRole('link', { name: locale.toUpperCase(), exact: true }),
      ).toHaveAttribute('aria-current', 'page')
      await expect(page.locator('.result')).toContainText('13 / 14')
      await page.getByLabel('1500 rpm', { exact: true }).check()
      await expect(page.locator('.result .good')).toBeVisible()
      await expect(page.locator('.result .bad')).toBeHidden()
    }
    expect(external).toEqual([])
  } finally {
    await ctx.close()
  }
})

for (const { locale, path, title, open } of languages) {
  test(`SEO.01 · ${locale} keyboard, small screen and matching entry into the live checker`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 760 })
    await page.goto('./' + path)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title)
    await page.evaluate(axe.source)
    const result = await page.evaluate(async () => {
      const check = await (window as Window & { axe?: typeof axe }).axe!.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      })
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        issues: check.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      }
    })
    expect(result).toEqual({ overflow: 0, issues: [] })
    const link = page.getByRole('link', { name: open, exact: true })
    await page.getByLabel('2000 rpm', { exact: true }).focus()
    await page.keyboard.press('ArrowLeft')
    await expect(page.locator('.result .good')).toBeVisible()
    await expect(link).not.toHaveAttribute('href', /sample=point/)
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('.result .bad')).toBeVisible()
    await link.click()
    await expect(page.getByRole('status')).toContainText('DIFFERENCE · axes')
    await expect(page.getByRole('status')).toContainText('13 / 14')
    await expect(page.locator('html')).toHaveAttribute('lang', locale)
    await expect(page.getByRole('table')).toContainText('2000 rpm')
  })
}

test('SEO.01 · offline navigation distinguishes portfolio documents, XML, images and the app shell', async ({
  context,
  page,
}) => {
  await page.goto('./?lang=de')
  await expect(page.getByRole('link', { name: 'Über das Projekt' })).toHaveAttribute(
    'href',
    './portfolio/',
  )
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  const fresh = await context.newPage()
  await fresh.goto('./portfolio/?from=cv')
  await expect(fresh.locator('h1')).toContainText('Zweimal 300 Nm.')
  await fresh.getByRole('link', { name: 'EN', exact: true }).click()
  await expect(fresh.locator('h1')).toContainText('300 Nm twice.')
  await fresh.getByLabel('1500 rpm', { exact: true }).check()
  await fresh.getByRole('link', { name: 'Try the live demo' }).click()
  await expect(fresh.getByRole('status')).toContainText('14 / 14')
  await expect(fresh.getByRole('link', { name: 'About this project' })).toHaveAttribute(
    'href',
    './portfolio/en/',
  )
  const map = await fresh.goto('./sitemap.xml')
  expect(map?.headers()['content-type']).toContain('xml')
  const pic = await fresh.goto('./share/solve-et-calibra-de.png')
  expect(pic?.headers()['content-type']).toContain('image/png')
})
