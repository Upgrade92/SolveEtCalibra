import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import axe from 'axe-core'

const route = './?guide=CR-291'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const step = (page: Page) => page.getByRole('heading', { level: 2 }).first()
const status = (page: Page) => page.getByRole('status')
const next = (page: Page) => page.getByRole('button', { name: /^(Weiter|Next) ·/ })
const prev = (page: Page) => page.getByRole('button', { name: /^(Zurück|Back) ·/ })

async function move(page: Page, title: string, forward = true) {
  await (forward ? next(page) : prev(page)).press('Enter')
  await expect(step(page)).toHaveText(title)
  await expect(step(page)).toBeFocused()
  await expect(step(page)).toBeInViewport()
  await expect(status(page)).toContainText(title)
}

test('UX.04 · start from a live edit, follow one archive and return to the same draft', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  const field = page.getByRole('spinbutton', { name: 'Rohwert' })
  await field.fill('843')
  await button(page, 'Arbeitsplatz').click()
  const link = page.getByRole('link', { name: 'Änderung verfolgen', exact: true })
  await expect(link).toHaveAttribute('href', route + '&lang=de')
  await link.click()
  const tour = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(step(tour)).toHaveText('Was darf sich ändern?')
  await expect(tour.getByRole('main')).toContainText('DEMO-EU')
  await expect(tour.getByRole('main')).toContainText('OrionCold')
  await expect(tour.getByRole('main')).toContainText('CR-291')
  await expect(tour.getByRole('main')).toContainText('750–1100 rpm')
  await move(tour, 'Welche Software gehört dazu?')
  await expect(tour.getByRole('main')).toContainText('BLD-291')
  await move(tour, 'Welche Werte ändern sich?')
  await expect(tour.getByRole('main')).toContainText(
    /IdleSpeed.*800.*900.*StartSpeed\[0\].*950.*1050/,
  )
  await expect(tour.getByRole('main')).toContainText('-20 °C · 10 V')
  await move(tour, 'Ist der Rückimport vollständig?')
  await expect(tour.getByRole('main')).toContainText('IMP-291')
  await move(tour, 'Welche Fahrzeuge nutzen den Stand?')
  await expect(tour.getByRole('main')).toContainText('DEC-291')
  await move(tour, 'Was ändert der Widerruf?')
  await expect(status(tour)).toContainText('Erneut prüfen · B, C')
  await move(tour, 'Ist die Pilotübergabe vollständig?')
  await expect(tour.getByRole('main')).toContainText('6/6')
  await expect(tour.getByRole('main')).toContainText('DR-01')
  await move(tour, 'Lässt sich der Befund wiederholen?')
  await expect(tour.getByRole('main')).toContainText('12/12')
  await expect(tour.getByRole('main')).toContainText('Keine Betriebsfreigabe')
  await expect(tour.getByRole('main')).toContainText('Erneut prüfen · B, C')
  await expect(tour.getByRole('link', { name: /Pilotarchiv/ })).toHaveAttribute(
    'href',
    './?contract=e8&archive=1&lang=de',
  )
  await expect(tour).not.toHaveURL(/#project|843/)
  expect(tour.workers().filter((w) => w.url().includes('engine.worker-'))).toHaveLength(1)
  await tour.getByRole('link', { name: 'Zurück zur Werkstatt' }).click()
  await page.getByRole('button', { name: /Fortsetzen/ }).click()
  await expect(field).toHaveValue('843')
})

test('UX.04 · a handoff file cannot stand in for the return, even after language change and reload', async ({
  page,
}) => {
  await page.goto(route + '&step=return&lang=en')
  const wrong = button(page, 'Try winter.cdfx')
  await wrong.press('Enter')
  await expect(status(page)).toContainText('CDFX · IMP-291')
  await expect(next(page)).toBeDisabled()
  await expect(button(page, '08 Archive')).toBeDisabled()
  await expect(status(page)).not.toContainText('7/7')
  await prev(page).press('Enter')
  await button(page, 'Check the CDFX return').press('Enter')
  await expect(next(page)).toBeDisabled()
  await button(page, 'DE').click()
  await expect(status(page)).toContainText('Falscher Beleg')
  await page.reload()
  await expect(next(page)).toBeDisabled()
  await button(page, 'return.cdfx prüfen').press('Enter')
  await expect(status(page)).toContainText('7/7')
  await move(page, 'Welche Fahrzeuge nutzen den Stand?')
  await button(page, 'trace.json').click()
  await expect(page.getByRole('dialog')).toContainText('BOM-291.2')
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(step(page)).toBeFocused()
  await expect(step(page)).toHaveText('Ist der Rückimport vollständig?')
  await expect(next(page)).toBeEnabled()
})

test('UX.04 · reverse lookup respects the excluded baseline and the frozen decision', async ({
  page,
}) => {
  await page.goto(route + '&step=withdrawal&vehicle=C&lang=en')
  const path = page.getByRole('region', { name: 'Reverse lookup' })
  await expect(path).toContainText(/C.*Winter_02.*BENCH-02.*IMP-291.*CR-291.*Engineer-12/)
  const history = page.getByRole('region', { name: 'Historical decision' })
  const saved = await history.innerText()
  expect(saved).toContain('QA-07')
  await page.getByRole('button', { name: /Vehicle A/ }).press('Enter')
  await expect(path).toContainText(/Serie_01.*BENCH-01/)
  await expect(status(page)).toContainText(/Vehicle A.*BENCH-01.*Unaffected/)
  await expect(path).not.toContainText(/CR-291|IMP-291/)
  await expect(path.getByRole('button')).toHaveCount(0)
  await page.getByRole('button', { name: /Vehicle B/ }).press('Enter')
  await expect(path).toContainText(/B.*Winter_02.*BENCH-02.*IMP-291.*CR-291/)
  await move(page, 'Which vehicles use this revision?', false)
  expect(await history.innerText()).toBe(saved)
  await move(page, 'What changes after revocation?')
  await page.getByRole('button', { name: /Vehicle C/ }).press('Enter')
  await path.getByRole('button', { name: 'Open order CR-291' }).press('Enter')
  await expect(step(page)).toHaveText('What can change?')
  await expect(step(page)).toBeFocused()
  await button(page, 'Return to vehicle C').press('Enter')
  await expect(page.getByRole('button', { name: /Vehicle C/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(status(page)).toContainText('Review required · B, C')
  expect(await history.innerText()).toBe(saved)
  await button(page, 'trace.json').click()
  await expect(page.getByRole('dialog').locator('pre')).toContainText('DEC-291')
  await page.keyboard.press('Escape')
  await button(page, 'DE').click()
  await page.goBack()
  await expect(page).toHaveURL(/lang=de/)
  await expect(step(page)).toHaveText('Was darf sich ändern?')
  await expect(button(page, 'Zurück zu Fahrzeug C')).toBeVisible()
})

test('UX.04 · direct offline entry at 320px, accessible evidence and byte-exact downloads', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./?contract=e8&lang=en')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.goto(route + '&lang=en')
  await expect(step(page)).toHaveText('What can change?')
  for (const [i, name] of [
    'trace.json',
    'engine.a2l',
    'trace.json',
    'return.cdfx',
    'trace.json',
    'change-plan.json',
    'pilot-handoff.json',
    'pilot-archive.json',
  ].entries()) {
    const opener = page.getByRole('button', { name, exact: true })
    await opener.press('Enter')
    const modal = page.getByRole('dialog', { name, exact: true })
    await expect(modal).toBeVisible()
    await expect(modal.getByRole('button', { name: 'Close', exact: true })).toBeFocused()
    await expect(modal).toContainText('SHA-256')
    if (i === 5) await expect(modal.locator('pre')).toContainText(/withdrawal.*BENCH-02/s)
    if (i === 7) await expect(modal.locator('pre')).toContainText('manifest')
    expect(await modal.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
    if (i === 3 || i === 7) {
      const file = page.waitForEvent('download')
      await modal.getByRole('button', { name: 'Download original' }).click()
      const result = await file
      expect(result.suggestedFilename()).toBe(name)
      const folder = i === 3 ? 'examples/e7/cold/' : 'examples/e8/'
      expect(await readFile(await result.path())).toEqual(await readFile(folder + name))
    }
    await page.keyboard.press('Escape')
    await expect(opener).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    if (i < 7) await next(page).press('Enter')
  }
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  expect(page.workers()).toHaveLength(0)
})

test('UX.04 · reject unknown, ambiguous or mixed context before showing results', async ({
  page,
}) => {
  for (const query of [
    'CR-292',
    'CR-291&guide=CR-292',
    'CR-291&vehicle=Z',
    'CR-291&step=unknown',
    'CR-291&step=archive&file=winter.cdfx',
    'CR-291&contract=e7',
    'CR-291#project=default',
  ]) {
    await page.goto('./?lang=en&guide=' + query)
    await expect(page.getByRole('alert')).toContainText('CONTEXT')
    await expect(next(page)).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Start CR-291' })).toHaveAttribute(
      'href',
      route + '&lang=en',
    )
  }
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
})

test('UX.04 · accessible navigation, impact and stop state', async ({ page }) => {
  await page.goto(route + '&lang=en')
  await expect(step(page)).toHaveText('What can change?')
  await page.evaluate(axe.source)
  async function check() {
    const errors = await page.evaluate(async () => {
      await document.fonts.ready
      const audit = await (window as Window & { axe?: typeof axe }).axe!.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      })
      return audit.violations.map(({ id, nodes }) => [id, nodes.map((n) => n.target)])
    })
    expect.soft(errors).toEqual([])
  }
  await check()
  const changes = await status(page).evaluateHandle((region) => {
    let updates = 0
    const observer = new MutationObserver((records) => {
      updates += records.length
    })
    observer.observe(region, { subtree: true, childList: true, characterData: true })
    return () => {
      observer.disconnect()
      return updates
    }
  })
  await button(page, '06 Revocation').click()
  await expect(status(page)).toContainText('Review required · B, C')
  expect(await changes.evaluate((finish) => finish())).toBe(1)
  await check()
  await button(page, '04 CDFX return').click()
  const enabled = await next(page).evaluate((el) => getComputedStyle(el).backgroundColor)
  await button(page, 'Try winter.cdfx').click()
  await check()
  // The text turns white immediately. Its background must already have the enabled colour.
  const background = await next(page).evaluateHandle((el) => {
    let first = ''
    const observer = new MutationObserver(() => {
      if (!el.matches(':disabled,[aria-disabled="true"]')) {
        first = getComputedStyle(el).backgroundColor
        observer.disconnect()
      }
    })
    observer.observe(el, { attributes: true, attributeFilter: ['disabled', 'aria-disabled'] })
    return () => first
  })
  await button(page, 'Check return.cdfx').press('Enter')
  await expect(next(page)).toBeEnabled()
  expect(await background.evaluate((read) => read())).toBe(enabled)
  await check()
})
