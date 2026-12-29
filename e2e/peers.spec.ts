import { navigate } from './navigation'
import { test, expect } from '@playwright/test'
test('explain an outlier in a hand-picked group, then drop below the minimum sample', async ({
  page,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('./?view=editor')
  for (let i = 1; i <= 4; i++) {
    await page.getByLabel('Aktive Variante').selectOption('Basis')
    await navigate(page, 'Varianten')
    await page.getByLabel('Variantenname').fill('Test' + i)
    await page.getByLabel('Kommentar', { exact: true }).fill('Vergleichsgruppe')
    await button('Variante anlegen').click()
    await expect(page.getByLabel('Aktive Variante')).toHaveValue('Test' + i)
    await navigate(page, 'Kalibrierdaten')
    await page.getByLabel('Rohwert', { exact: true }).fill(String(900 + i))
    await page.getByLabel('Kommentar', { exact: true }).fill('Referenz ' + i)
    await button('Änderung speichern').click()
    await expect(page.getByText('Referenz ' + i, { exact: true })).toBeVisible()
  }
  await page.getByLabel('Aktive Variante').selectOption('Basis')
  await navigate(page, 'Vergleich')
  await button('Variantenprüfung').click({ timeout: 3000 })
  await expect(button('Gruppe prüfen')).toBeDisabled()
  await expect(page.getByLabel('Referenz Getriebe', { exact: true })).toHaveCount(0)
  for (let i = 1; i <= 4; i++) await page.getByLabel('Referenz Test' + i, { exact: true }).check()
  await button('Gruppe prüfen').click()
  await button('Auffällig').click()
  await expect(page.getByText('1–1 von 1', { exact: true })).toBeVisible()
  await button('Einzelwerte IdleSpeed').click()
  await expect(page.getByText('901 rpm', { exact: true })).toBeVisible()
  await expect(page.getByText('899,5 … 905,5 rpm', { exact: true })).toBeVisible()
  await page.getByLabel('Referenz Test4', { exact: true }).uncheck()
  await expect(page.getByText('901 rpm', { exact: true })).toHaveCount(0)
  await button('Gruppe prüfen').click()
  await expect(button('Ohne Wertung')).toContainText('32')
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
