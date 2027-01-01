import { expect, test, type Page } from '@playwright/test'
import { navigate } from './navigation'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })

test('workshop · one grouped menu and short footer across views, with the current destination exposed', async ({
  page,
}) => {
  await page.goto('./?lang=en')
  const nav = page.getByRole('navigation', { name: 'Workspace navigation' })
  await expect(nav.getByRole('button', { expanded: true })).toHaveCount(0)
  for (const [name, group, leaf] of [
    ['Calibration data', 'Calibrate', 'Calibration data'],
    ['Variants', 'Variants', 'Branch & merge'],
    ['Vehicle', 'Vehicle', 'Configure vehicle'],
    ['Review', 'Review & release', 'Review'],
    ['Tasks', 'Review & release', 'Tasks'],
  ] as const) {
    await navigate(page, name)
    await expect(page.locator('h1')).toHaveText(name)
    await expect(nav.getByRole('button', { expanded: true })).toHaveText(new RegExp('^' + group))
    await expect(nav.locator('[aria-current=page]')).toHaveText(leaf)
    await expect(page.locator('footer.source-links a')).toHaveCount(4)
    await expect(page.getByRole('link', { name: 'About this project' })).toHaveAttribute(
      'href',
      './portfolio/en/',
    )
    await expect(page.locator('footer a[href*="contract"]')).toHaveCount(0)
  }
  await button(page, 'Pilot & evidence').click()
  await expect(nav.getByRole('link', { name: /pilot archive/i })).toBeVisible()
  await expect(nav.locator('[aria-current=page]')).toHaveText('Tasks')
  await button(page, 'Workspace').click()
  await expect(page.locator('h1')).toHaveText('Workspace')
  await expect(page.locator('footer.source-links a')).toHaveCount(4)
})

test('workshop · blocked actions explain role, missing reason and review lock without committing', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  await navigate(page, 'Prüfung')
  const reject = button(page, 'Review ablehnen'),
    approve = button(page, 'Review bestätigen')
  const tooltip = page.getByRole('tooltip')
  await expect(reject).toBeDisabled()
  await reject.hover()
  await expect(tooltip).toContainText('Prüfstelle')
  await page.keyboard.press('Escape')
  await expect(tooltip).toHaveCount(0)
  await field(page, 'Rolle').selectOption('authority')
  await field(page, 'Kommentar').fill('   ')
  await reject.focus()
  await expect(reject).toHaveAccessibleDescription(/Kommentar/)
  await reject.press('Enter')
  await expect(tooltip).toContainText('Kommentar')
  await expect(approve).toBeDisabled()
  const reason = 'Prüfbericht fehlt für diesen Kaltstart.'
  await field(page, 'Kommentar').fill(reason)
  await reject.click()
  await expect(page.locator('.review-rejected')).toContainText(reason)
  await expect(approve).toHaveCount(0)
  await page.reload()
  await navigate(page, 'Prüfung')
  await field(page, 'Rolle').selectOption('pilot')
  await expect(page.locator('.review-rejected')).toContainText(reason)
  const release = button(page, 'Stand freigeben')
  await expect(release).toBeDisabled()
  await release.focus()
  await expect(tooltip).toContainText('abgelehnt')
  await button(page, 'Korrektur bearbeiten').click()
  await field(page, 'Rohwert').fill('817')
  await field(page, 'Kommentar').fill('Korrektur zum Prüfbericht')
  await button(page, 'Änderung speichern').click()
  await expect(page.getByText('Korrektur zum Prüfbericht', { exact: true })).toBeVisible()
  await navigate(page, 'Prüfung')
  await expect(approve).toBeDisabled()
  await expect(release).toBeDisabled()
  await field(page, 'Rolle').selectOption('authority')
  await field(page, 'Kommentar').fill('Bericht nachgeprüft')
  await approve.click()
  await expect(page.getByText('Review bestätigt', { exact: true })).toBeVisible()
  await navigate(page, 'Audit-Log')
  await button(page, 'EN').click()
  await expect(page.locator('.audit details').filter({ hasText: reason })).toContainText(
    'Review rejected',
  )
})

test('workshop · sample project keeps existing drafts separate, matrix targets the right cell and four tasks are available', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor&lang=de')
  const raw = field(page, 'Rohwert')
  await raw.fill('849')
  await field(page, 'Kommentar').fill('Offener Entwurf')
  await page.getByRole('button', { name: /^Projekte\b/ }).click()
  await button(page, 'Orion GT als Beispiel anlegen').click()
  await button(page, 'Beispiel speichern').click()
  const opening = context.waitForEvent('page')
  await page.getByRole('link', { name: 'In neuem Tab öffnen' }).click()
  const demo = await opening
  await expect(field(demo, 'Rohwert')).toHaveValue('800')
  await button(demo, 'Kennlinie · FanDuty').click()
  await expect(demo.locator('.cell-preview button')).toHaveCount(6)
  await button(demo, 'Kennfeld · TorqueMap').click()
  const cells = demo.locator('.cell-preview button')
  await expect(cells).toHaveCount(12)
  const cell = demo.getByRole('button', { name: /^TorqueMap\[10\] · 335$/ })
  await cell.click()
  await expect(field(demo, 'Rohwert')).toHaveValue('335')
  await expect(demo.locator('.detail .intro code')).toHaveText('TorqueMap[10]')
  await field(demo, 'Rohwert').fill('321')
  await field(demo, 'Kommentar').fill('Feldversuch')
  await button(demo, 'Änderung speichern').click()
  await expect(cells.nth(10)).toContainText('321')
  await navigate(demo, 'Aufgaben')
  await button(demo, 'Gesamtes Projekt').click()
  await expect(demo.locator('.task-choices button')).toHaveCount(4)
  await button(demo, 'EN').click()
  await expect(demo.locator('.task-choices')).toContainText('Check the fan curve')
  await demo.close()
  await button(page, 'Im aktuellen Projekt bleiben').click()
  await expect(raw).toHaveValue('849')
  await expect(page.getByRole('textbox', { name: 'Kommentar', exact: true })).toHaveValue(
    'Offener Entwurf',
  )
})

test('workshop · touch help and compact menus fit a narrow screen', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 680 }, hasTouch: true })
  try {
    await page.goto('./?view=editor&lang=en')
    await field(page, 'Role').selectOption('authority')
    await navigate(page, 'Review')
    const reject = button(page, 'Reject review')
    await reject.scrollIntoViewIfNeeded()
    const box = await reject.boundingBox()
    await page.touchscreen.tap(box!.x + 20, box!.y + 10)
    await expect(page.getByRole('tooltip')).toContainText('comment')
    await expect(reject).toBeDisabled()
    await expect(page.locator('.review-rejected')).toHaveCount(0)
    await expect(page.getByRole('tooltip')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  } finally {
    await page.close()
  }
})

test('workshop · long variant names expand with the header and wrap in the open picker', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=en')
  await navigate(page, 'Variants')
  const variant = page.locator('header .variant select')
  const initial = await variant.evaluate((e) => e.clientWidth)
  const id = 'Winter_Test_Alpenpass_Revision_2026_Q4_Nord_Projekt_233'
  await field(page, 'Variant name').fill(id)
  await field(page, 'Comment').first().fill('Long variant label')
  await button(page, 'Create variant').click()
  await variant.selectOption(id)
  await field(page, 'Role').selectOption('authority')
  await expect(variant).toHaveValue(id)
  expect(await variant.evaluate((e) => e.clientWidth)).toBeGreaterThan(initial)
  for (const width of [1440, 995, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    // Creating a branch can scroll to the form. Start each header check at the top.
    await page.locator('header').scrollIntoViewIfNeeded()
    const role = await page.locator('header .role select').boundingBox()
    const search = await page.locator('header .finder-toggle').boundingBox()
    if (width <= 550) expect(role!.x + role!.width).toBeLessThanOrEqual(search!.x)
    for (const selector of ['.role', '.variant']) {
      const control = page.locator('header ' + selector + ' select')
      await expect(control).toBeInViewport({ ratio: 1 })
      await control.click()
      const option = control.locator('option:checked')
      if (await control.evaluate(() => CSS.supports('appearance', 'base-select'))) {
        await expect(option).toBeVisible()
        await expect(option).toHaveCSS('justify-content', 'center')
        expect(await option.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true)
        await expect(option).toBeInViewport({ ratio: 1 })
      }
      await page.keyboard.press('Escape')
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
  }
})
