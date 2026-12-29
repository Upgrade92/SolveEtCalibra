import { navigate } from './navigation'
import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

test('compare, swap, filter, export and select an ancestor without editing the active project', async ({
  page,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const select = (name: string) => page.getByLabel(name, { exact: true })
  await page.goto('./?view=editor')
  await expect(select('Rohwert')).toHaveValue('800')
  await navigate(page, 'Vergleich')
  const row = page.locator('.diff-row')
  await expect(row).toHaveCount(3)
  await expect(select('Variante A')).toHaveValue('Basis')
  await expect(select('Variante B')).toHaveValue('Winter')
  await expect(select('Variante B').locator('option')).toHaveCount(2)
  await expect(row.filter({ hasText: 'IdleSpeed' })).toContainText('+100 rpm')
  await row.filter({ hasText: 'EgrLimit' }).locator('summary').click()
  await expect(page.getByText('OR-GT-001', { exact: true })).toBeVisible()
  await button('Stände tauschen').click()
  await expect(row.filter({ hasText: 'IdleSpeed' })).toContainText('-100 rpm')
  await button('Werte').click()
  await expect(row).toHaveCount(2)
  await select('Parameter suchen').fill('drehzahl')
  await expect(row).toHaveCount(2)
  await select('Parameter suchen').fill('idle')
  await expect(row).toHaveCount(1)
  const download = page.waitForEvent('download')
  await button('Vergleich als CSV').click()
  const file = await download
  const data = await readFile(await file.path())
  expect(data.toString()).toContain('IdleSpeed')
  expect(data.toString()).not.toContain('StartSpeed')
  expect(data.toString()).toContain('"-100"')
  await expect(
    page.getByText(createHash('sha256').update(data).digest('hex'), { exact: true }),
  ).toBeVisible()
  await select('Variante A').selectOption('Basis')
  await expect(page.getByText('Beide Seiten zeigen dieselbe Revision.')).toBeVisible()
  await select('Stand A').selectOption({ index: 2 })
  await expect(row).toContainText(['+20 rpm'])
  await expect(select('Aktive Variante')).toHaveValue('Basis')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(row).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await button('Menü').click()
  await navigate(page, 'Kalibrierdaten')
  await expect(select('Rohwert')).toHaveValue('800')
})
