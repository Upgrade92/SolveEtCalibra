import { navigate } from './navigation'
import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
const role = (p: Page, user: string) => field(p, 'Rolle').selectOption(user)
async function create(page: Page) {
  await page.goto('./?view=editor')
  await navigate(page, 'Aufgaben')
  await button(page, 'Neue Aufgabe').click()
  await field(page, 'Titel').fill('Kaltstart prüfen')
  await field(page, 'Funktionsgruppe').selectOption('Thermik')
  const owner = field(page, 'Zuständig')
  await expect(owner.locator('option[value=engineer]')).toBeDisabled()
  await field(page, 'Funktionsgruppe').selectOption('Motor')
  await expect(owner.locator('option[value=engineer]')).toBeEnabled()
  await owner.selectOption('engineer')
  await field(page, 'Kommentar').fill('Startdrehzahl mit dem Winterstand vergleichen')
  await button(page, 'Aufgabe anlegen').click()
  await expect(page.getByRole('heading', { name: 'Kaltstart prüfen' })).toBeVisible()
}
async function advance(page: Page, action: string, caption: string, note: string, status: string) {
  const next = field(page, 'Nächster Schritt')
  await next.selectOption(action)
  await expect(button(page, caption)).toBeDisabled()
  await field(page, 'Kommentar').fill(note)
  await button(page, caption).click()
  await expect(
    page
      .getByRole('region', { name: 'Aufgabendetails' })
      .getByText(status, { exact: true })
      .first(),
  ).toBeVisible()
}
test('takes a task from assignment through resubmission while the separate vehicle review remains open', async ({
  page,
}) => {
  await create(page)
  await role(page, 'engineer')
  await expect(button(page, 'Neue Aufgabe')).toBeDisabled()
  await advance(page, 'start', 'Starten', 'Gegenprobe beginnt', 'In Arbeit')
  await advance(page, 'submit', 'Zur Prüfung geben', 'Erstes Ergebnis', 'Zur Prüfung')
  await button(page, 'Parameter der Gruppe Motor öffnen').click({ timeout: 3000 })
  await expect(field(page, 'Parameter filtern')).toHaveValue('Motor')
  await field(page, 'Rohwert').fill('802')
  await field(page, 'Kommentar').fill('Korrektur nach Einreichung')
  await button(page, 'Änderung speichern').click()
  await expect(page.getByText('Korrektur nach Einreichung')).toBeVisible()
  await button(page, 'Zurück zu A-005').click()
  await role(page, 'authority')
  await expect(page.getByText(/Stand hat sich seit der Einreichung geändert/)).toBeVisible()
  await expect(field(page, 'Nächster Schritt').locator('option[value=accept]')).toHaveCount(0)
  await advance(page, 'return', 'Zurückgeben', 'Geänderten Stand prüfen', 'In Arbeit')
  await role(page, 'engineer')
  await advance(page, 'submit', 'Zur Prüfung geben', 'Korrektur geprüft', 'Zur Prüfung')
  await role(page, 'authority')
  await advance(page, 'accept', 'Aufgabe abschließen', 'Aufgabenprüfung abgeschlossen', 'Erledigt')
  await page.reload()
  await navigate(page, 'Aufgaben')
  await page.getByRole('button', { name: /^A-005 / }).click()
  await expect(page.getByText('Aufgabenprüfung abgeschlossen', { exact: true })).toBeVisible()
  await expect(page.getByText('Erstes Ergebnis', { exact: true })).toBeVisible()
  await navigate(page, 'Prüfung')
  await role(page, 'authority')
  await expect(button(page, 'Review bestätigen')).toBeVisible()
})
test('escalation, reassignment, project search and offline mobile task history', async ({
  page,
  context,
}) => {
  await create(page)
  await role(page, 'engineer')
  await advance(page, 'escalate', 'Eskalieren', 'Prüfstand fehlt', 'Eskaliert')
  await role(page, 'admin')
  await button(page, 'Bei mir').click()
  await expect(page.getByRole('heading', { name: 'Kaltstart prüfen' })).toBeVisible()
  await button(page, 'Bei mir').click()
  await field(page, 'Nächster Schritt').selectOption('assign')
  await field(page, 'Zuständig').selectOption('pilot')
  await advance(page, 'assign', 'Neu zuweisen', 'Pilot übernimmt', 'Offen')
  await field(page, 'Aktive Variante').selectOption('Winter')
  await expect(page.getByText('Noch keine Aufgaben.')).toBeVisible()
  await button(page, 'Gesamtes Projekt').click()
  await field(page, 'Aufgaben suchen').fill('kaltstart')
  await button(page, 'Basis aktivieren').click()
  await expect(field(page, 'Aktive Variante')).toHaveValue('Basis')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await button(page, 'Menü').click()
  await navigate(page, 'Aufgaben')
  await page.getByRole('button', { name: /^A-005 / }).click()
  await expect(page.getByText('Pilot übernimmt', { exact: true })).toBeVisible()
  await expect(page.getByText('Prüfstand fehlt', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
