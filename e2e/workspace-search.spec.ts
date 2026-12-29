import { navigate } from './navigation'
import { test, expect, type Page } from '@playwright/test'
const button = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: true })
const popup = (p: Page) => p.getByRole('dialog')
const term = (p: Page) => popup(p).getByRole('searchbox')
const field = (p: Page, name: string) => p.getByRole('textbox', { name, exact: true })
async function search(p: Page, q: string) {
  await p.keyboard.press('Control+k')
  await expect(term(p)).toBeFocused()
  await term(p).fill(q)
}
test('UX.02 · search beyond the first page by keyboard and return to the original live edit', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  const raw = page.getByLabel('Rohwert', { exact: true })
  await raw.fill('842')
  await field(page, 'Kommentar').fill('Entwurf schützen')
  await search(page, 'Cranking speed')
  const hit = popup(page).getByRole('button', { name: /StartSpeed/ })
  await expect(hit).toContainText('Startdrehzahl')
  await expect(hit).toContainText('Basis')
  await page.keyboard.press('ArrowDown')
  await expect(hit).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Startdrehzahl', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Kalibrierdaten', level: 1 })).toBeFocused()
  await button(page, 'Zurück zu Kalibrierdaten').click()
  await expect(raw).toHaveValue('842')
  await expect(field(page, 'Kommentar')).toHaveValue('Entwurf schützen')
  await expect(page).not.toHaveURL(/StartSpeed|Cranking|842/)
})
test('UX.02 · ambiguous choices are never opened by typing, and Escape restores the initiating field', async ({
  page,
}) => {
  await page.goto('./?view=editor')
  const note = field(page, 'Kommentar')
  await note.fill('Stehen lassen')
  await search(page, 'speed')
  await expect(popup(page).getByRole('button', { name: /Speed/ })).toHaveCount(2)
  await page.keyboard.press('Enter')
  await expect(popup(page)).toBeVisible()
  await term(page).focus()
  await page.keyboard.press('Escape')
  await expect(note).toBeFocused()
  await expect(note).toHaveValue('Stehen lassen')
  await button(page, 'Import').click()
  await page.keyboard.press('Control+k')
  await expect(term(page)).toHaveCount(0)
  await expect(popup(page)).toHaveCount(1)
})
test('UX.02 · exact journal event opens with its evidence and returns to a partially completed form', async ({
  page,
}) => {
  await page.goto('./?view=editor')
  await navigate(page, 'Aufgaben')
  await button(page, 'Neue Aufgabe').click()
  await page.getByLabel('Titel', { exact: true }).fill('Entwurf Aufgabe')
  await search(page, 'Template created')
  await popup(page)
    .getByRole('button', { name: /Vorlage erstellt/ })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Audit-Log' })).toBeVisible()
  await expect(page.getByLabel('Historie durchsuchen')).toHaveValue(/^[a-f0-9]{64}$/)
  await expect(page.locator('.audit details[open] pre')).toContainText('template')
  await button(page, 'Zurück zu Aufgaben').click()
  await expect(page.getByLabel('Titel', { exact: true })).toHaveValue('Entwurf Aufgabe')
})
test('UX.02 · distinguish a real order and its audit trail from a synthetic CR-291 guide', async ({
  page,
}) => {
  await page.goto('./?view=editor')
  await navigate(page, 'Aufgaben')
  await button(page, 'Neue Aufgabe').click()
  await page.getByLabel('Titel', { exact: true }).fill('CR-291 lokal')
  await page.getByLabel('Funktionsgruppe').selectOption('Motor')
  await field(page, 'Kommentar').fill('Erstsichtung')
  await button(page, 'Aufgabe anlegen').click()
  await expect(page.getByRole('heading', { name: 'CR-291 lokal' })).toBeVisible()
  await button(page, 'Arbeitsplatz').click()
  await search(page, 'CR-291')
  await expect(popup(page).getByRole('link', { name: /Geführte Änderung/ })).toHaveAttribute(
    'href',
    './?guide=CR-291',
  )
  await expect(
    popup(page).getByRole('link', { name: /Ein Auftrag, zwei Fahrzeugstände/ }),
  ).toHaveAttribute('href', './?contract=e7&trace=1')
  await expect(popup(page).getByRole('button', { name: /Aufgabe angelegt/ })).toBeVisible()
  await popup(page)
    .getByRole('button', { name: /Auftrag öffnen/ })
    .click()
  await expect(page.getByRole('region', { name: 'Aufgabendetails' })).toContainText('CR-291 lokal')
  await button(page, 'Zurück zu Arbeitsplatz').click()
  await expect(page.getByRole('heading', { name: 'Arbeitsplatz' })).toBeFocused()
})
test('UX.02 · the directory opens a copy only on explicit selection and never in the current tab', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor&lang=en')
  await button(page, 'DE').click()
  await button(page, /^Projekte\b/).click()
  await button(page, 'Kopie anlegen').click()
  await page.getByLabel('Lokaler Projektname').fill('Prüfung Nord')
  await button(page, 'Kopie speichern').click()
  await expect(page.getByRole('link', { name: 'In neuem Tab öffnen' })).toBeVisible()
  await page.keyboard.press('Escape')
  await field(page, 'Kommentar').fill('Stammprojekt')
  await search(page, 'Prüfung Nord')
  const result = popup(page).getByRole('link', { name: /Prüfung Nord/ })
  await expect(result).toContainText('Nur Katalogeintrag')
  expect(context.pages()).toHaveLength(1)
  const opened = page.waitForEvent('popup')
  await result.click()
  const other = await opened
  await expect(button(other, /^Projekte\b/)).toContainText('Prüfung Nord')
  await expect(field(other, 'Kommentar')).toHaveValue('')
  await other.close()
  await expect(field(page, 'Kommentar')).toHaveValue('Stammprojekt')
  await expect(page).not.toHaveURL(/#project/)
})
test('UX.02 · bilingual offline search, pagination, stale replies and 320 px layout', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.goto('./?lang=en')
  await expect(button(page, 'Search workspace Ctrl K')).toBeVisible()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await button(page, 'Search workspace Ctrl K').click()
  await term(page).fill('0x')
  await popup(page).getByRole('button', { name: 'Parameters', exact: true }).click()
  await expect(popup(page).getByRole('button', { name: /IdleSpeed/ })).toBeVisible()
  await button(page, 'Next').click()
  await expect(popup(page).getByRole('button', { name: /FuelPressure/ })).toBeVisible()
  await expect(popup(page).getByText('5–8 / 32')).toBeVisible()
  await button(page, 'Next').click()
  await expect(popup(page).getByRole('button', { name: /FanStart/ })).toBeVisible()
  await term(page).fill('Leerlaufdrehzahl')
  await expect(popup(page).getByRole('button', { name: /IdleSpeed/ })).toContainText('Idle speed')
  await term(page).fill('Idle')
  await term(page).fill('unmatched#876')
  await expect(popup(page).getByText('No matches.', { exact: true })).toBeVisible()
  await expect(popup(page).getByRole('button', { name: /IdleSpeed/ })).toHaveCount(0)
  await term(page).fill('StartSpeed')
  await popup(page).getByRole('button', { name: 'DE', exact: true }).click()
  await expect(term(page)).toHaveValue('StartSpeed')
  await expect(popup(page).getByRole('button', { name: /StartSpeed/ })).toContainText(
    'Startdrehzahl',
  )
  expect(await popup(page).evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(button(page, 'Werkstatt durchsuchen Strg K')).toBeFocused()
})

test('UX.02 · reselecting the edited parameter keeps its draft and a second lookup can be reversed', async ({
  page,
}) => {
  await page.goto('./?view=editor')
  const note = field(page, 'Kommentar')
  await note.fill('Erster Entwurf')
  await search(page, 'IdleSpeed')
  await popup(page)
    .getByRole('button', { name: /IdleSpeed/ })
    .click()
  await expect(note).toHaveValue('Erster Entwurf')
  await search(page, 'StartSpeed')
  await popup(page)
    .getByRole('button', { name: /StartSpeed/ })
    .click()
  await expect(page.getByRole('heading', { name: 'Startdrehzahl', exact: true })).toBeVisible()
  await note.fill('Zweiter Entwurf')
  await search(page, 'Template created')
  await popup(page)
    .getByRole('button', { name: /Vorlage erstellt/ })
    .click()
  await button(page, 'Zurück zu Kalibrierdaten').click()
  await expect(note).toHaveValue('Zweiter Entwurf')
  await button(page, 'Zurück zu Kalibrierdaten').click()
  await expect(note).toHaveValue('Erster Entwurf')
})
