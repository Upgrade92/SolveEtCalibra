import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import spec from '../contracts/e6/openapi.json' with { type: 'json' }

test('E6 · eight examples without a project, API request or login, including offline on a phone', async ({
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
  await page.goto('./?contract=e6&lang=de#project=does-not-exist')
  await expect(page).toHaveTitle('SolveEtCalibra · API-Vertrag')
  await expect(page.getByRole('heading', { name: 'API-Vertrag für Orion GT' })).toBeVisible()
  const step = page.getByRole('region', { name: 'Beispielablauf' }).getByRole('button')
  await expect(step).toHaveCount(8)
  const { examples } = spec.components
  const responses = [
    examples.Imported,
    examples.Imported,
    examples.Reused,
    examples.VersionConflict,
    examples.Checked,
    examples.Challenge,
    examples.Receipt,
    examples.Export,
  ]
  const requests = [
    examples.Import,
    examples.Import,
    examples.Changed,
    examples.Offline,
    null,
    examples.ChallengeRequest,
    examples.Release,
    null,
  ]
  const json = page.locator('pre')
  for (const [i, sample] of responses.entries()) {
    await step.nth(i).click()
    await expect(step.nth(i)).toHaveAttribute('aria-current', 'step')
    await expect(json).toHaveText(JSON.stringify(sample.value, null, 2))
    await page.getByRole('button', { name: 'Anfrage' }).click()
    const input = requests[i]
    if (input) await expect(json).toHaveText(JSON.stringify(input.value, null, 2))
    else await expect(json).toContainText('keinen Nachrichtenkörper')
    await page.getByRole('button', { name: 'Antwort' }).click()
  }
  await step.nth(3).click()
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · API contract')
  await expect(json).toContainText('VERSION_CONFLICT')
  await expect(page.getByText('HTTP 409')).toBeVisible()
  await page.setViewportSize({ width: 320, height: 780 })
  await page.getByRole('combobox', { name: 'Example workflow' }).selectOption('7')
  await expect(json).toContainText(examples.Export.value.evidenceSha256)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Retry a transfer' })).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download OpenAPI' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('openapi.json')
  expect(
    (await readFile(await file.path())).equals(await readFile('contracts/e6/openapi.json')),
  ).toBe(true)
  expect(await page.evaluate(async () => await indexedDB.databases())).toEqual([])
  expect(unexpected).toEqual([])
})
test('E6 · the workbench opens the contract in the same tab and keeps the unsaved draft', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=en')
  const note = page.getByRole('textbox', { name: 'Comment', exact: true })
  await note.fill('Keep this local')
  await page.getByRole('button', { name: 'Integration & API', exact: true }).click()
  await page.getByRole('link', { name: 'API contract' }).click()
  const guide = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(guide.getByRole('heading', { name: 'Orion GT API contract' })).toBeVisible()
  await expect(guide).toHaveURL(/\?contract=e6&lang=en$/)
  await guide.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(note).toHaveValue('Keep this local')
})
