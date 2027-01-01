import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'

const route = './?contract=e7&evidence=1'
async function download(page: Page, name: string, filename: string) {
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name, exact: true }).click()
  const file = await downloading
  expect(file.suggestedFilename()).toBe(filename)
  const path = await file.path()
  const bytes = await readFile(path)
  return { bytes, path }
}

test('E7 · save the same index on both sides of revocation, with the exact CLI reports', async ({
  page,
}) => {
  await page.goto('./?contract=e7&roundtrip=1&lang=de')
  await page.getByRole('link', { name: 'Nachweisindex' }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · Nachweisindex')
  const status = page.getByRole('status')
  await expect(status).toContainText('5/5 Verweise gültig')
  const plan = await download(page, 'Prüfplan', 'orion-evidence-plan.json')
  expect(JSON.parse(plan.bytes.toString())).toEqual(
    JSON.parse(await readFile('contracts/e7/orion-evidence-plan.json', 'utf8')),
  )
  const schema = await download(page, 'JSON-Schema', 'qualification-evidence.schema.json')
  expect(JSON.parse(schema.bytes.toString())).toEqual(
    JSON.parse(await readFile('contracts/e7/qualification-evidence.schema.json', 'utf8')),
  )
  await page.locator('.qa-files summary').click()
  const original = await readFile('examples/e7/orion-evidence.json')
  for (const checkpoint of ['recorded', 'revoked'] as const) {
    const revoked = checkpoint === 'revoked'
    if (revoked) {
      await page.getByRole('button', { name: /Nach Widerruf/ }).click()
      await expect(status).toContainText('REVOKED · SUMS-03')
      await expect(status).toContainText('3/5')
      await expect(page.getByRole('button', { name: /SUMS-04/ })).toContainText('Betroffen')
      await expect(page.locator('.qa-reasons')).toContainText('proofId')
    }
    const doc = await download(page, 'Index speichern', 'orion-evidence-clean.json')
    expect(doc.bytes.equals(original)).toBe(true)
    const report = await download(
      page,
      'Prüfbericht speichern',
      'orion-report-clean-' + checkpoint + '.json',
    )
    const observed = JSON.parse(report.bytes.toString())
    const cli = spawnSync(
      process.execPath,
      ['scripts/check-qualification.mjs', ...(revoked ? ['--after-revocation'] : []), doc.path],
      { encoding: 'utf8' },
    )
    expect(cli.status, cli.stderr).toBe(revoked ? 2 : 0)
    expect(JSON.parse(cli.stdout)).toEqual(observed)
    expect(observed.indexSha256).toBe(createHash('sha256').update(original).digest('hex'))
    expect(observed.affected).toEqual(revoked ? ['SUMS-03', 'SUMS-04'] : [])
  }
  await page.getByRole('button', { name: /Bei Erfassung/ }).click()
  await expect(status).toContainText('Index vollständig')
})

test('E7 · show direct and downstream failures across both independent scopes', async ({
  page,
}) => {
  await page.goto(route + '&lang=de')
  const status = page.getByRole('status')
  const chain = page.getByRole('group', { name: 'Nachweiskette' })
  for (const [name, code, count, field] of [
    ['Richtiger Beleg, falsches Ziel', 'SCOPE', 2, 'scope'],
    ['Neue Software, gleiche RXSWIN', 'SOFTWARE', 1, 'GT-02'],
    ['RXSWIN geändert', 'RXSWIN', 1, 'ECM_01.rxswin'],
    ['Falsche Importversion', 'IMPORT', 3, 'importId'],
    ['Prüfsumme geändert', 'HASH', 2, 'sha256'],
    ['Pflichtbeleg fehlt', 'MISSING', 2, 'requirement'],
    ['Doppelter Verweis', 'DUPLICATE', 3, 'requirement'],
    ['Veraltete Revision', 'STALE', 1, 'TCM_01.revision'],
    ['Werkzeugtest fehlgeschlagen', 'FAILED', 4, 'result'],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(status).toContainText(code + ' ·')
    await expect(status).toContainText(count + '/5')
    await expect(page.locator('.qa-reasons')).toContainText(field)
    await expect(chain.getByRole('button', { name: /Gültig/ })).toHaveCount(count)
    if (code === 'SCOPE')
      await expect(page.locator('.trace-compare code')).toHaveText(['GT_EU', 'ECU_02'])
    if (code === 'SOFTWARE')
      await expect(page.locator('.trace-compare code')).toHaveText([
        'ECM_01-SW1 · OR-GT-001',
        'ECM_01-SW2 · OR-GT-001',
      ])
  }
  await chain.getByRole('button', { name: /SUMS-04/ }).click()
  await expect(page.locator('.qa-detail')).toContainText('GT-417')
  await expect(status).toContainText('FAILED')
})

test('E7 · inspect the cold offline index at 320px with no project or service access', async ({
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
  await page.goto('./?contract=e7&lang=en#project=absent')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Calibration round trip' }).click()
  await page.getByRole('link', { name: 'Evidence index' }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · Evidence index')
  await page.getByRole('combobox', { name: 'Test case' }).selectOption('hash')
  await expect(page.getByRole('status')).toContainText('HASH · SUMS-02')
  await page.getByRole('button', { name: /After revocation/ }).press('Enter')
  await page.getByRole('button', { name: /SUMS-04/ }).press('Enter')
  await page.locator('.qa-detail summary').click()
  await page.locator('.qa-files summary').click()
  const json = page.locator('.qa-detail pre')
  const saved = await json.innerText()
  await expect(page.locator('.qa-files')).toContainText('--after-revocation')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const en = await download(page, 'Save index', 'orion-evidence-hash.json')
  await page.getByRole('button', { name: 'DE', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Prüffall' })).toHaveValue('hash')
  await expect(page.getByRole('button', { name: /SUMS-04/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('button', { name: /Nach Widerruf/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(json).toBeVisible()
  expect(await json.innerText()).toBe(saved)
  const de = await download(page, 'Index speichern', 'orion-evidence-hash.json')
  expect(de.bytes.equals(en.bytes)).toBe(true)
  expect(
    JSON.parse(
      (
        await download(page, 'Prüfbericht speichern', 'orion-report-hash-revoked.json')
      ).bytes.toString(),
    ).findings.map((f: { code: string }) => f.code),
  ).toEqual(['HASH', 'REVOKED'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  expect(unexpected).toEqual([])
})

test('E7 · workbench opens the independent evidence view without losing a draft', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=en')
  const draft = page.getByRole('textbox', { name: 'Comment', exact: true })
  await draft.fill('Keep this comment')
  await page.getByRole('button', { name: 'Pilot & evidence', exact: true }).click()
  await page.getByRole('link', { name: /^Evidence index$/ }).click()
  const guide = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(guide.getByRole('status')).toContainText('5/5 valid references')
  await expect(guide).toHaveURL(/\?contract=e7&evidence=1&lang=en$/)
  await guide.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(draft).toHaveValue('Keep this comment')
})
