import { test, expect, type Locator, type Page } from '@playwright/test'
import axe from 'axe-core'
import { navigate } from './navigation'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const raw = (page: Page) => page.getByRole('spinbutton', { name: /^(Rohwert|Raw value)$/ })
const heading = (page: Page) => page.getByRole('heading', { level: 1 })

// A focused element can still be scrolled away, clipped by a nested viewport or covered.
async function focused(control: Locator) {
  await expect(control).toBeFocused()
  await expect(control).toBeInViewport({ ratio: 0.98 })
  expect(
    await control.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      const top = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
      return (
        el.matches(':focus-visible') &&
        el.contains(top) &&
        ((style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2) ||
          (el.tagName === 'H1' && style.textDecorationLine === 'underline'))
      )
    }),
  ).toBe(true)
}

async function find(page: Page, query: string) {
  await page.keyboard.press('Control+k')
  const field = page.getByRole('searchbox', { name: /^(Suchbegriff|Search term)$/ })
  await focused(field)
  await expect(field).toHaveAccessibleDescription(/Orion GT.*Basis.*ECM_01/)
  await page.keyboard.type(query)
  const hit = page.getByRole('dialog').getByRole('button', { name: new RegExp(query) })
  await expect(hit).toBeVisible()
  await expect(page.getByRole('dialog').getByRole('status')).toContainText(
    // The sample also has an evidence entry mentioning StartSpeed.
    query === 'StartSpeed'
      ? /(Treffer insgesamt|Total results) 2/
      : /(Treffer insgesamt|Total results) 1/,
  )
  await page.keyboard.press('ArrowDown')
  await focused(hit)
  await page.keyboard.press('Enter')
  await expect(raw(page)).toBeVisible()
  await focused(heading(page))
}

async function toField(page: Page, label: string) {
  await page.keyboard.press('Tab')
  await focused(button(page, label))
  await page.keyboard.press('Enter')
  await focused(raw(page))
}

test('UX.03 · keyboard only from workspace to editor, dialog and back to the exact draft', async ({
  page,
}) => {
  const key = (key: string) => page.keyboard.press(key)
  await page.goto('./?lang=de')
  await expect(heading(page)).toHaveText('Arbeitsplatz')
  await key('Tab')
  await focused(page.getByRole('link', { name: 'Zum Inhalt' }))
  await key('Enter')
  await key('Tab')
  await focused(button(page, 'Kalibrierung öffnen'))
  await find(page, 'IdleSpeed')
  await toField(page, 'Zum ausgewählten Parameter')
  await key('Control+a')
  await page.keyboard.type('842')
  await key('Control+k')
  await focused(page.getByRole('searchbox'))
  await key('Escape')
  await focused(raw(page))
  await find(page, 'StartSpeed')
  await toField(page, 'Zum ausgewählten Parameter')
  await expect(raw(page)).toHaveValue('290')
  expect(await raw(page).evaluate((el: HTMLInputElement) => el.labels?.length)).toBe(1)
  await key('Shift+Tab')
  await focused(button(page, 'Verringern'))
  await key('Shift+Tab')
  await focused(button(page, 'Attribute'))
  for (const name of ['Verlauf', 'Wert', 'Zurück zum Seitenanfang']) {
    await key('Shift+Tab')
    await focused(button(page, name))
  }
  await key('Enter')
  await focused(heading(page))
  await key('Shift+Tab')
  await focused(button(page, 'Zurück zu Kalibrierdaten'))
  await key('Enter')
  await focused(raw(page))
  await expect(raw(page)).toHaveValue('842')
})

test('UX.03 · import stays modal and both close paths restore the opener', async ({ page }) => {
  await page.goto('./?lang=de')
  await expect(heading(page)).toHaveText('Arbeitsplatz')
  await find(page, 'StartSpeed')
  const trigger = button(page, 'Import')
  for (let n = 0; n < 5 && !(await trigger.evaluate((el) => el === document.activeElement)); n++)
    await page.keyboard.press('Tab')
  await focused(trigger)
  for (const key of ['Escape', 'Enter']) {
    await page.keyboard.press('Enter')
    const modal = page.getByRole('dialog', { name: 'Import · Basis' })
    await expect(modal).toBeVisible()
    const close = modal.getByRole('button', { name: 'Schließen', exact: true })
    await focused(close)
    await page.keyboard.press('Shift+Tab')
    await focused(modal.getByRole('button', { name: 'EN', exact: true }))
    await page.keyboard.press('Tab')
    await focused(close)
    await page.keyboard.press(key)
    await expect(modal).toHaveCount(0)
    await focused(trigger)
  }
})

for (const [width, height] of [
  [640, 512],
  [320, 256],
] as const) {
  test(`UX.03 · EN reflow ${width} × ${height}, reduced motion and error recovery`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./?lang=en')
    await expect(heading(page)).toHaveText('Workspace')
    await expect(page.getByRole('button', { name: /Search workspace/ })).toHaveCSS(
      'transition-duration',
      '0s',
    )
    await find(page, 'StartSpeed')
    await toField(page, 'Go to selected parameter')
    const input = raw(page)
    await page.keyboard.press('Control+a')
    await page.keyboard.type('999')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveAccessibleDescription(/StartSpeed.*100.*600.*rpm.*Limit exceeded/)
    const notice = page.getByRole('status').filter({ hasText: 'Limit exceeded' })
    await expect(
      page.locator('small').filter({ hasText: 'Preview · 999 rpm · Limit exceeded' }),
    ).toBeInViewport()
    await expect(notice).toHaveText('Preview · 999 rpm · Limit exceeded')
    await focused(input)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
    await page.keyboard.press('Control+a')
    await page.keyboard.press('Backspace')
    await expect(input).toHaveAccessibleDescription(/Enter a number/)
    await page.keyboard.type('301')
    await expect(input).toHaveAttribute('aria-invalid', 'false')
    await expect(input).toHaveAccessibleDescription(/StartSpeed.*301 rpm/)
    await expect(page.getByRole('status')).toHaveText('Preview · 301 rpm')
    await expect(notice).toHaveCount(0)
    await page.emulateMedia({ forcedColors: 'active' })
    await focused(input)
    await page.keyboard.press('Control+k')
    await focused(page.getByRole('searchbox'))
    await page.keyboard.press('Escape')
    await focused(input)
    await expect(input).toHaveValue('301')
  })
}

test('UX.03 · compact menu and privacy dialog return focus one layer at a time', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./?lang=de')
  await expect(heading(page)).toHaveText('Arbeitsplatz')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const menu = button(page, 'Menü')
  await focused(menu)
  await page.keyboard.press('Enter')
  await focused(button(page, 'Menü einklappen'))
  await page.keyboard.press('Shift+Tab')
  const privacy = button(page, 'Daten & Datenschutz')
  await focused(privacy)
  await page.keyboard.press('Enter')
  await focused(button(page, 'Schließen'))
  await page.keyboard.press('Escape')
  await focused(privacy)
  await page.keyboard.press('Escape')
  await focused(menu)
})

test('UX.03 · search status stays mounted for misses, results and paging', async ({ page }) => {
  await page.goto('./?lang=en')
  await expect(heading(page)).toHaveText('Workspace')
  await page.keyboard.press('Control+k')
  const dialog = page.getByRole('dialog')
  const term = dialog.getByRole('searchbox')
  const region = dialog.getByRole('status')
  const original = await region.elementHandle()
  await expect(region).toHaveAttribute('aria-atomic', 'true')
  await term.fill('not-a-match#')
  await expect(region).toContainText('No matches. Try')
  await term.fill('0x')
  await dialog.getByRole('button', { name: 'Parameters', exact: true }).click()
  await expect(region).toContainText('Total results 32')
  await dialog.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(region).toContainText('From result 5')
  expect(await original.evaluate((el) => el.isConnected)).toBe(true)
  await focused(term)
})

async function audit(page: Page) {
  await page.evaluate(axe.source)
  const violations = await page.evaluate(async () => {
    await document.fonts.ready
    const { violations } = await (window as Window & { axe?: typeof axe }).axe!.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return violations.map(({ id, nodes }) => ({
      id,
      failures: nodes.map((n) => [n.target, n.failureSummary]),
    }))
  })
  expect.soft(violations).toEqual([])
}

test('UX.03 · automated accessibility checks on the workspace, search, editor and dialogs', async ({
  page,
}) => {
  await page.goto('./?lang=de')
  await expect(heading(page)).toHaveText('Arbeitsplatz')
  await expect(page.getByRole('button', { name: /^Offene Aufgaben \d+$/ })).toBeEnabled()
  await audit(page)
  await page.keyboard.press('Control+k')
  await page.keyboard.type('IdleSpeed')
  const hit = page.getByRole('dialog').getByRole('button', { name: /IdleSpeed/ })
  await expect(hit).toBeVisible()
  await audit(page)
  await hit.click()
  await raw(page).fill('9000')
  await audit(page)
  for (const name of ['Import', 'Export', 'Projekte']) {
    await page.getByRole('button', { name: new RegExp('^' + name + '\\b') }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await audit(page)
    await page.keyboard.press('Escape')
  }
})

test('workshop · task counts and the long English role stay accessible at 320 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('./?view=editor&lang=en')
  await page.locator('header .role select').selectOption('authority')
  await navigate(page, 'Tasks')
  await expect(page.locator('.task-choices button')).toHaveCount(3)
  await expect(button(page, 'Unfinished 3')).toBeVisible()
  await audit(page)
})
