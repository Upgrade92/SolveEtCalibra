import { test, expect } from '@playwright/test'
import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import reference from '../examples/e6/orion-responses.json' with { type: 'json' }

test('E6 · the seven response sequences identify the first mismatch and download the selected input', async ({
  page,
}) => {
  await page.goto('./?contract=e6&lang=de')
  await page.getByRole('link', { name: 'Antwortfolgen prüfen' }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · Antwortfolgen prüfen')
  const result = page.getByRole('status')
  const steps = page.getByRole('group', { name: 'Antwortfolge' }).getByRole('button')
  await expect(steps).toHaveCount(18)
  await expect(result).toHaveText('Folge konsistent · 18/18')
  for (const [name, index, code, before, after] of [
    ['Falscher Mandant', 2, 'TENANT', 'tenant-lyra', 'tenant-orion'],
    ['Veränderte Wiederholung', 13, 'REPLAY', '8', '9'],
    ['Offline-Stand überschrieben', 5, 'OFFLINE_WRITE', 'HTTP 409', 'HTTP 201'],
    ['Vertauschter Beleg', 9, 'DECISION', 'proof-042', 'proof-099'],
    ['Entzogenes Zugriffsrecht', 16, 'ACCESS', 'HTTP 403', 'HTTP 201'],
    ['Veränderter Export', 17, 'EXPORT', '8', '9'],
    ['Referenzlauf', 18, '', '9', '9'],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(result).toContainText(
      (code ? 'Erste Abweichung' : 'Folge konsistent') + ' · ' + index + '/18',
    )
    if (code) await expect(result.locator('code')).toHaveText(code)
    await expect(steps.nth(index - 1)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.trace-compare code')).toHaveText([before, after])
    const event = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Protokoll herunterladen' }).click()
    const file = await event
    const path = await file.path()
    const data = JSON.parse(await readFile(path, 'utf8'))
    if (code) {
      expect(data.responses[index - 1]).not.toEqual(reference.responses[index - 1])
      data.responses[index - 1] = reference.responses[index - 1]
    }
    expect(data).toEqual(reference)
    if (code === 'REPLAY' || !code) {
      expect(file.suggestedFilename()).toBe(code ? 'orion-retry.json' : 'orion-clean.json')
      const cli = spawnSync(process.execPath, ['scripts/check-conformance.mjs', path], {
        encoding: 'utf8',
      })
      expect(cli.status).toBe(code ? 2 : 0)
      expect(JSON.parse(cli.stdout)).toMatchObject(
        code ? { ok: false, issue: { code, index } } : { ok: true, checked: 18 },
      )
    }
  }
})

test('E6 · inspect a stopped sequence offline on a phone, switch languages and return without opening a project', async ({
  page,
  context,
  baseURL,
}) => {
  const unexpected: string[] = []
  context.on('request', (req) => {
    const url = new URL(req.url())
    if (
      req.method() !== 'GET' ||
      url.origin !== new URL(baseURL!).origin ||
      url.pathname.includes('/v1/')
    )
      unexpected.push(req.url())
  })
  page.on('worker', (worker) => unexpected.push(worker.url()))
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('./?contract=e6&trace=1&lang=de#project=absent')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('combobox', { name: 'Prüffall' }).selectOption('retry')
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · Check response sequences')
  await expect(page.getByRole('combobox', { name: 'Test case' })).toHaveValue('retry')
  await expect(page.getByRole('status')).toContainText('First mismatch · 13/18')
  await expect(page.locator('.trace-compare code')).toHaveText(['8', '9'])
  const last = page.getByRole('button', { name: /^18 · .*Not checked$/ })
  await last.press('Enter')
  await expect(last).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.trace-detail summary').click()
  await expect(page.locator('.trace-detail pre')).toHaveText(
    JSON.stringify(reference.responses[17]!.body, null, 2),
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('link', { name: 'Back to API contract' }).click()
  await expect(page.getByRole('heading', { name: 'Orion GT API contract' })).toBeVisible()
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  expect(unexpected).toEqual([])
})
