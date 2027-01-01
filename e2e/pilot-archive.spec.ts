import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const route = './?contract=e8&archive=1&lang='
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const archive = (page: Page) => page.locator('input[accept*="application/json"]')
const receipt = (page: Page) => page.locator('input[accept*=".sha256"]')
const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex') + '\n'
async function save(page: Page, name: string) {
  const downloading = page.waitForEvent('download')
  await button(page, name).click()
  const file = await downloading
  const path = await file.path()
  return { path, name: file.suggestedFilename(), bytes: await readFile(path) }
}
test('E8 · a fresh browser context with no projects receives the actual handoff and repeats the report offline', async ({
  page,
  browser,
}) => {
  test.setTimeout(60000)
  await page.goto('./?contract=e8&lang=de')
  await page.getByRole('combobox', { name: 'Datensatz' }).selectOption('limit')
  await expect(page.getByText('DR-02', { exact: true })).toBeVisible()
  const report = await save(page, 'Prüfbericht speichern')
  const sent = await save(page, 'Pilotarchiv speichern')
  const proof = await save(page, 'Prüfwert speichern')
  expect(proof.bytes.toString()).toBe(digest(sent.bytes))
  const href = await page.getByRole('link', { name: 'Pilotarchiv prüfen' }).getAttribute('href')
  const destination = new URL(href!, page.url())
  await page.close()
  const other = await browser.newContext({ viewport: { width: 320, height: 820 } })
  try {
    const fresh = await other.newPage()
    await fresh.goto(new URL('./?contract=e8&lang=en', destination).href)
    await expect.poll(() => fresh.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    await other.setOffline(true)
    await fresh.goto(destination.href)
    await expect(fresh).toHaveTitle('SolveEtCalibra · Pilotarchiv')
    const result = fresh.getByRole('status')
    await expect(result).toContainText('12/12')
    await archive(fresh).setInputFiles(sent.path)
    await expect(fresh.getByText('DR-02', { exact: true })).toBeVisible()
    await receipt(fresh).setInputFiles(proof.path)
    await expect(fresh.getByText('Stimmt überein', { exact: true })).toBeVisible()
    await button(fresh, 'EN').click()
    await expect(result).toContainText('Return verified')
    await expect(fresh.getByText('Match', { exact: true })).toBeVisible()
    expect((await save(fresh, 'Save replayed result')).bytes.equals(report.bytes)).toBe(true)
    expect(await fresh.evaluate(() => indexedDB.databases())).toEqual([])
    expect(await fresh.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    const verification = await save(fresh, 'Save verification report')
    const cli = spawnSync(process.execPath, ['scripts/check-archive.mjs', sent.path, proof.path], {
      encoding: 'utf8',
    })
    expect(cli.status, cli.stderr).toBe(0)
    expect(JSON.parse(verification.bytes.toString())).toEqual(JSON.parse(cli.stdout))
  } finally {
    await other.close()
  }
})
test('E8 · an open deviation remains blocked even with twelve matching entries and six checked items', async ({
  page,
}) => {
  await page.goto('./?contract=e8&lang=en')
  await page.getByRole('combobox', { name: 'Data set' }).selectOption('deviation')
  await expect(page.getByRole('status')).toContainText('DEVIATION')
  const blocked = await save(page, 'Save pilot archive')
  expect(blocked.name).toBe('pilot-archive-blocked.json')
  await page.goto(route + 'en')
  await archive(page).setInputFiles(blocked.path)
  const status = page.getByRole('status')
  await expect(status).toContainText('Handoff still blocked')
  await expect(status).toContainText('12/12')
  await expect(status).toContainText('6/6')
  await expect(page.getByRole('region', { name: 'Replay result' })).toContainText('DEVIATION')
  const cli = spawnSync(process.execPath, ['scripts/check-archive.mjs', blocked.path], {
    encoding: 'utf8',
  })
  expect(cli.status, cli.stderr).toBe(2)
  expect(JSON.parse(cli.stdout)).toEqual(
    JSON.parse((await save(page, 'Save verification report')).bytes.toString()),
  )
})
test('E8 · detect all repacked counterexamples before showing any successful replay', async ({
  page,
}) => {
  await page.goto(route + 'de')
  const selector = page.getByRole('combobox', { name: 'Datensatz' })
  await expect(page.getByRole('status')).toContainText('Rückgabe geprüft')
  for (const [key, code, file] of [
    ['missing', 'MISSING', 'engine.a2l'],
    ['duplicate', 'DUPLICATE', 'winter.cdfx'],
    ['extra', 'EXTRA', ''],
    ['foreign', 'SOURCE', 'handoff-records.json'],
    ['report', 'REPORT', 'pilot-handoff-report.json'],
  ] as const) {
    await selector.selectOption(key)
    await expect(page.getByRole('alert')).toContainText(code)
    if (file) await expect(page.getByRole('alert')).toContainText(file)
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect(button(page, 'Wiederholten Befund speichern')).toHaveCount(0)
  }
  await button(page, 'EN').click()
  await expect(page.getByRole('alert')).toContainText('REPORT')
  await page.getByRole('combobox').selectOption('sample')
  const clean = await save(page, 'Save pilot archive')
  expect(clean.bytes.equals(await readFile('examples/e8/pilot-archive.json'))).toBe(true)
})
test('E8 · retain a separate digest across files and language, never reuse the previous verdict', async ({
  page,
}) => {
  await page.goto(route + 'en')
  await receipt(page).setInputFiles('examples/e8/pilot-archive.sha256')
  await expect(page.getByText('Match', { exact: true })).toBeVisible()
  await page.getByRole('combobox').selectOption('blocked')
  await expect(page.getByRole('alert')).toContainText('RECEIPT')
  await button(page, 'DE').click()
  await expect(page.getByRole('alert')).toContainText('RECEIPT')
  await button(page, 'Prüfwert entfernen').click()
  await expect(page.getByRole('status')).toContainText('Übergabe bleibt gesperrt')
  await expect(page.getByText('Nicht verglichen', { exact: true })).toBeVisible()
  await receipt(page).setInputFiles({
    name: 'invalid.sha256',
    mimeType: 'text/plain',
    buffer: Buffer.alloc(67),
  })
  await expect(page.getByRole('alert')).toContainText('64')
  await expect(page.getByRole('status')).toHaveCount(0)
})
test('E8 · invalid or oversized archives hide all stale outputs and are not echoed', async ({
  page,
}) => {
  await page.goto(route + 'en')
  await expect(page.getByRole('status')).toContainText('Return verified')
  for (const buffer of [Buffer.from('{"name":"never display"}'), Buffer.alloc(262145)]) {
    await archive(page).setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer })
    await expect(page.getByRole('alert')).toContainText('256 KiB')
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect(button(page, 'Save verification report')).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText('never display')
  }
  await archive(page).setInputFiles('examples/e8/pilot-archive.json')
  await expect(page.getByRole('status')).toContainText('Return verified')
})
test('E8 · the workbench opens the archive in place without touching the current edit', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=en')
  const input = page.getByRole('textbox', { name: 'Comment', exact: true })
  await input.fill('My local edit')
  await page.getByRole('button', { name: 'Pilot & evidence', exact: true }).click()
  await page.getByRole('link', { name: /^Pilot archive$/ }).click()
  const target = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(target).toHaveTitle('SolveEtCalibra · Pilot archive')
  await expect(target.getByRole('status')).toContainText('12/12')
  await target.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(input).toHaveValue('My local edit')
})
