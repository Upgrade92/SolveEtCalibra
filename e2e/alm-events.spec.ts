import { test, expect, type Page } from '@playwright/test'
import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import reference from '../examples/e7/orion-events.json' with { type: 'json' }
import schema from '../contracts/e7/alm-events.schema.json' with { type: 'json' }

async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name, exact: true }).click()
  return event
}

test('E7 · inspect the late retry and locate each single deviation in the saved trace', async ({
  page,
}) => {
  await page.goto('./?contract=e6&lang=de')
  await page.getByRole('link', { name: 'ALM-Ereignisse prüfen' }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · ALM-Ereignisse prüfen')
  const result = page.getByRole('status')
  const rows = page.getByRole('group', { name: 'Zustellungen' }).getByRole('button')
  await expect(rows).toHaveCount(7)
  await expect(result).toContainText('4 Statuswechsel · 3 Wiederholungen')
  await expect(rows.nth(4)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.trace-compare code')).toHaveText([
    'v41 · In Prüfung',
    'v42 · Geprüft',
  ])
  const spec = await download(page, 'JSON-Schema')
  expect(spec.suggestedFilename()).toBe('alm-events.schema.json')
  expect(JSON.parse(await readFile(await spec.path(), 'utf8'))).toEqual(schema)
  for (const [name, index, code, expected, actual] of [
    ['Geänderte Wiederholung', 2, 'ID_REUSE', 'In Prüfung', 'Geprüft'],
    ['Falscher Mandant', 3, 'TENANT', 'tenant-orion', 'tenant-lyra'],
    ['Unbekannter Vorgang', 3, 'MAPPING', 'CB-815', 'CB-819'],
    ['Versionslücke', 4, 'GAP', '42', '43'],
    ['Veraltete Meldung', 5, 'STALE', 'jira-41', 'jira-late'],
    ['Version doppelt vergeben', 2, 'VERSION_REUSE', 'jira-41', 'jira-other'],
    ['Falscher Nachweis', 6, 'EVIDENCE', '8', '9'],
    ['Prüfung übersprungen', 1, 'TRANSITION', 'In Prüfung', 'Geprüft'],
    ['Referenzlauf', 5, '', 'v41 · In Prüfung', 'v42 · Geprüft'],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(result).toContainText(
      code ? 'Erste Abweichung · ' + index + '/7' : 'Verlauf konsistent · 7/7',
    )
    if (code) await expect(result.locator('code')).toHaveText(code)
    await expect(rows.nth(index - 1)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.trace-compare code')).toHaveText([expected, actual])
    const file = await download(page, 'Ereignisse speichern')
    const path = await file.path()
    const saved = JSON.parse(await readFile(path, 'utf8'))
    if (code) {
      expect(saved.events[index - 1]).not.toEqual(reference.events[index - 1])
      saved.events[index - 1] = reference.events[index - 1]
    }
    expect(saved).toEqual(reference)
    if (code === 'STALE' || !code) {
      expect(file.suggestedFilename()).toBe(code ? 'orion-alm-stale.json' : 'orion-alm-clean.json')
      const cli = spawnSync(process.execPath, ['scripts/check-alm.mjs', path], { encoding: 'utf8' })
      expect(cli.status, cli.stderr).toBe(code ? 2 : 0)
      expect(JSON.parse(cli.stdout)).toMatchObject(
        code
          ? { ok: false, checked: 4, issue: { code, index } }
          : { ok: true, checked: 7, applied: 4, replays: 3 },
      )
    }
  }
})

test('E7 · open offline and preserve selection and event bytes across languages without project access', async ({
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
  await page.goto('./?contract=e6&lang=de#project=absent')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.getByRole('link', { name: 'ALM-Ereignisse prüfen' }).click()
  await page.getByRole('combobox', { name: 'Prüffall' }).selectOption('gap')
  await expect(page.getByRole('status')).toContainText('Erste Abweichung · 4/7')
  const row = page.getByRole('group', { name: 'Zustellungen' }).getByRole('button').last()
  await row.press('Enter')
  await page.locator('.trace-detail summary').click()
  const json = page.locator('.trace-detail pre')
  await expect(json).toHaveText(JSON.stringify(reference.events[6], null, 2))
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Test case' })).toHaveValue('gap')
  await expect(page.getByRole('status')).toContainText('First mismatch · 4/7')
  const last = page.getByRole('group', { name: 'Deliveries' }).getByRole('button').last()
  await expect(last).toHaveAttribute('aria-pressed', 'true')
  await expect(last).toContainText('Not checked')
  await expect(json).toBeVisible()
  await expect(json).toHaveText(JSON.stringify(reference.events[6], null, 2))
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('link', { name: 'Back to API contract' }).click()
  await expect(page.getByRole('heading', { name: 'Orion GT API contract' })).toBeVisible()
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  expect(unexpected).toEqual([])
})

test('E7 · opening ALM events from the workbench keeps an unsaved draft intact', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=en')
  const note = page.getByRole('textbox', { name: 'Comment', exact: true })
  await note.fill('Keep this local')
  await page.getByRole('button', { name: 'Integration & API', exact: true }).click()
  await page.getByRole('link', { name: /^Check ALM events$/ }).click()
  const guide = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(guide.getByRole('heading', { name: 'Check ALM events' })).toBeVisible()
  await expect(guide).toHaveURL(/\?contract=e7&lang=en$/)
  await guide.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(note).toHaveValue('Keep this local')
})
