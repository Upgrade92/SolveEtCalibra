import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
const route = './?contract=e7&kit=1&lang='
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  const file = await event
  const path = await file.path()
  return { path, name: file.suggestedFilename(), bytes: await readFile(path) }
}
test('E7 · each rejection is paired with its control, switching languages preserves the selection', async ({
  page,
}) => {
  await page.goto(route + 'de')
  await expect(page).toHaveTitle('SolveEtCalibra · Qualifizierungsvorlagen')
  await expect(page.getByRole('status')).toContainText('7/7')
  await page.getByRole('button', { name: /REQ-07/ }).click()
  await expect(page.getByRole('region', { name: 'Prüfpaar' })).toContainText('REVOKED')
  await button(page, 'EN').click()
  await expect(page.getByRole('region', { name: 'Test pair' })).toContainText('BENCH-02')
  await expect(page.getByRole('status')).toContainText('7/7')
  await expect(page.getByText('TCL', { exact: true })).toBeVisible()
})

test('E7 · every downloadable scenario agrees with the CLI and the blank template has no proof', async ({
  page,
}) => {
  test.setTimeout(60000)
  await page.goto(route + 'de')
  for (const [sample, code, count] of [
    ['sample', '', 7],
    ['blank', 'INCOMPLETE', 0],
    ['link', 'LINK', 6],
    ['stale', 'STALE', 6],
    ['wrong', 'RESULT', 6],
    ['reuse', 'CHANGE', 7],
  ] as const) {
    await page.getByRole('combobox', { name: 'Datensatz' }).selectOption(sample)
    const status = page.getByRole('status')
    await expect(status).toContainText(count + '/7')
    await expect(status).toContainText(code || 'Paket vollständig')
    const kit = await download(page, 'Paket speichern')
    if (sample === 'sample' || sample === 'blank')
      expect(
        kit.bytes.equals(
          await readFile(
            'examples/e7/qualification-' + (sample === 'sample' ? 'kit' : 'template') + '.json',
          ),
        ),
      ).toBe(true)
    const report = await download(page, 'Prüfbericht speichern')
    const cli = spawnSync(process.execPath, ['scripts/check-kit.mjs', kit.path], {
      encoding: 'utf8',
    })
    expect(cli.status).toBe(code ? 2 : 0)
    expect(JSON.parse(report.bytes.toString())).toEqual(JSON.parse(cli.stdout))
  }
})
test('E7 · editable bilingual notes survive added defaults, replay and reimport', async ({
  page,
}) => {
  await page.goto(route + 'de')
  await button(page, 'Vorlage ausfüllen').click()
  const impact = page.getByRole('textbox', { name: 'Tool Impact', exact: true })
  await impact.fill('Meine Gegenprüfung verlangt zwei Originalbelege.')
  await button(page, 'EN').click()
  await expect(impact).toHaveValue('')
  await impact.fill('My check requires two original records.')
  await button(page, 'DE').click()
  await expect(impact).toHaveValue('Meine Gegenprüfung verlangt zwei Originalbelege.')
  await button(page, 'Beispieltexte ergänzen').click()
  await expect(impact).toHaveValue('Meine Gegenprüfung verlangt zwei Originalbelege.')
  await button(page, 'Prüfpaare ausführen').click()
  await expect(page.getByRole('status')).toContainText('Paket vollständig')
  const doc = await download(page, 'Paket speichern')
  const data = JSON.parse(doc.bytes.toString())
  expect(data.assessment.impact.en).toContain('two original records')
  expect(data.evidence).toHaveLength(7)
  expect(data.change.action).toBe('retest')
  expect(data.tcl).toBeNull()
  await page.getByRole('combobox', { name: 'Datensatz' }).selectOption('blank')
  await expect(page.getByRole('status')).toContainText('0/7')
  await page.locator('input[type=file]').setInputFiles(doc.path)
  await expect(page.getByRole('status')).toContainText('Paket vollständig')
  await page.getByText('Einsatz und Bewertung', { exact: true }).click()
  await expect(page.getByText('Meine Gegenprüfung verlangt zwei Originalbelege.')).toBeVisible()
})
test('E7 · invalid or oversized input removes all previous results without copying user text to the page', async ({
  page,
}) => {
  await page.goto(route + 'en')
  await expect(page.getByRole('status')).toContainText('7/7')
  for (const buffer of [Buffer.from('{"name":"do not display"}'), Buffer.alloc(262145)]) {
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer })
    await expect(page.getByRole('alert')).toContainText('256 KiB')
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect(button(page, 'Save report')).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText('do not display')
  }
  await page.locator('input[type=file]').setInputFiles('examples/e7/qualification-kit.json')
  await expect(page.getByRole('status')).toContainText('7/7')
})
test('E7 · first offline view at 320px uses the cached checker without opening a project', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('./?contract=e7&pilot=1&lang=en')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Qualification kit' }).click()
  await expect(page.getByRole('status')).toContainText('7/7')
  await page.getByRole('combobox', { name: 'Requirement' }).selectOption('REQ-06')
  await expect(page.getByRole('region', { name: 'Test pair' })).toContainText('RAW')
  await page.getByRole('combobox', { name: 'Data set' }).selectOption('stale')
  await expect(page.getByRole('status')).toContainText('STALE')
  await button(page, 'DE').click()
  await expect(page.getByRole('status')).toContainText('6/7')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await button(page, 'Vorlage ausfüllen').click()
  await expect(page.getByRole('textbox', { name: 'Tool Impact', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
})
test('E7 · workbench launches an isolated kit while preserving unsaved input', async ({ page }) => {
  await page.goto('./?view=editor&lang=en')
  const draft = page.getByRole('textbox', { name: 'Comment', exact: true })
  await draft.fill('Keep this draft')
  await page.getByRole('button', { name: 'Pilot & evidence', exact: true }).click()
  await page.getByRole('link', { name: /^Qualification kit$/ }).click()
  const guide = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(guide.getByRole('status')).toContainText('7/7')
  await guide.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(draft).toHaveValue('Keep this draft')
})
