import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const route = './?contract=e7&trace=1&lang='
async function download(page: Page, name: string, expected: string) {
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name, exact: true }).click()
  const file = await downloading
  expect(file.suggestedFilename()).toBe(expected)
  const path = await file.path()
  return { path, bytes: await readFile(path) }
}
test('E7 · forward order, reverse receipt and exact history across a withdrawal', async ({
  page,
}) => {
  await page.goto(route + 'de')
  const status = page.getByRole('status')
  const chain = page.getByRole('region', { name: 'Belegkette' })
  await expect(status).toContainText('Auftrag nachgewiesen · CR-291')
  await expect(page.getByRole('table')).toContainText('StartSpeed[0]-20 °C · 10 V')
  await expect(chain).toContainText('BLD-291')
  await expect(chain).toContainText('IMP-291')
  await page.locator('.ct-history summary').click()
  const before = await page.locator('.ct-history pre').innerText()
  const fleet = page.getByRole('group', { name: 'Fahrzeugübersicht' })
  const a = fleet.getByRole('button', { name: /Fahrzeug A/ })
  const old = await a.innerText()
  await page.getByRole('button', { name: /Nach Widerruf/ }).click()
  await expect(status).toContainText('Erneut zu prüfen · B, C')
  await expect(status).toContainText('REVOKED · BENCH-02')
  expect(await a.innerText()).toBe(old)
  await expect(a).toContainText('Unberührt')
  for (const [id, pair] of [
    ['B', 'TCM_01'],
    ['C', 'THM_01'],
  ]) {
    const car = fleet.getByRole('button', { name: new RegExp('Fahrzeug ' + id) })
    await expect(car).toContainText('Erneut zu prüfen')
    await expect(car).toContainText('ECM_01 · ' + pair)
    await car.click()
    await expect(chain).toContainText(/Winter_02.*BENCH-02.*IMP-291.*CR-291/)
    await expect(chain).toContainText('Engineer-12')
  }
  await chain.getByRole('button', { name: 'BENCH-02' }).click()
  await expect(page.locator('.ct-cars [data-match=true]')).toHaveCount(2)
  await expect(a).toHaveAttribute('data-match', 'false')
  await page.getByRole('combobox', { name: 'Suche ab' }).selectOption('BENCH-01')
  await expect(page.locator('.ct-cars [data-match=true]')).toHaveCount(1)
  await expect(a).toHaveAttribute('data-match', 'true')
  await a.click()
  await expect(chain).not.toContainText('CR-291')
  await expect(chain).toContainText('Serie_01')
  expect(await page.locator('.ct-history pre').innerText()).toBe(before)
  await page.getByRole('button', { name: /Bei Freigabe/ }).click()
  await expect(status).toContainText('Auftrag nachgewiesen')
  await expect(a).toHaveAttribute('aria-pressed', 'true')
  expect(await page.locator('.ct-history pre').innerText()).toBe(before)
})

test('E7 · stops each counterexample without reusing the last valid fleet', async ({ page }) => {
  await page.goto(route + 'de')
  for (const [name, code] of [
    ['EgrLimit außerhalb des Auftrags', 'SCOPE · EgrLimit'],
    ['Drehzahl über der Grenze', 'RANGE · IdleSpeed'],
    ['Falscher Betriebspunkt', 'SCOPE · StartSpeed[1]'],
    ['Vertauschte Achsen', 'AXES · StartSpeed[0]'],
    ['Gleicher Text, anderer Rohwert', 'RAW · Mode'],
    ['Andere Software, gleiche RXSWIN', 'BUILD · build'],
    ['Falsche Importversion', 'IMPORT · exchange'],
    ['Fremdes Projekt', 'CONTEXT · project'],
    ['Reifegrad fehlt', 'METADATA · IdleSpeed'],
    ['Bericht zum falschen Stand', 'BENCH · report'],
    ['Fahrzeug C fehlt', 'PLM · plm'],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(page.getByRole('status')).toContainText(code)
    await expect(page.locator('.ct-cars, .ct-history, .ct-clock')).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'Referenzlauf' }).click()
  await expect(page.getByRole('status')).toContainText('Auftrag nachgewiesen')
})

test('E7 · downloads reproduce the exact CLI outputs and original files', async ({ page }) => {
  await page.goto(route + 'en')
  await page.locator('.ct-files summary').click()
  for (const name of ['engine.a2l', 'controller.txt', 'winter.cdfx', 'return.cdfx']) {
    const saved = await download(page, name, name)
    expect(saved.bytes.equals(await readFile('examples/e7/cold/' + name))).toBe(true)
  }
  const original = await readFile('examples/e7/cold/trace.json')
  for (const checkpoint of ['release', 'revoked'] as const) {
    const revoked = checkpoint === 'revoked'
    if (revoked) await page.getByRole('button', { name: /After revocation/ }).click()
    const trace = await download(page, 'Save case', 'cold-clean.json')
    expect(trace.bytes.equals(original)).toBe(true)
    const result = await download(page, 'Save report', 'cold-report-clean-' + checkpoint + '.json')
    const report = JSON.parse(result.bytes.toString())
    const run = spawnSync(
      process.execPath,
      ['scripts/check-trace.mjs', ...(revoked ? ['--after-revocation'] : []), trace.path],
      { encoding: 'utf8' },
    )
    expect(run.status, run.stderr).toBe(revoked ? 2 : 0)
    expect(JSON.parse(run.stdout)).toEqual(report)
    expect(report.traceSha256).toBe(createHash('sha256').update(original).digest('hex'))
  }
})

test('E7 · first trace visit offline at 320px preserves the selected vehicle and time across DE/EN', async ({
  page,
  context,
}) => {
  const requests: string[] = []
  page.on('worker', (worker) => requests.push(worker.url()))
  context.on('request', (req) => {
    if (req.method() !== 'GET' || req.url().includes('/v1/')) requests.push(req.url())
  })
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('./?contract=e7&evidence=1&lang=en')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.getByRole('link', { name: 'One order, two vehicle configurations' }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · One order, two vehicle configurations')
  await page.getByRole('button', { name: /After revocation/ }).press('Enter')
  await page
    .getByRole('group', { name: 'Vehicle impact' })
    .getByRole('button', { name: /Vehicle C/ })
    .press('Enter')
  await page.locator('.ct-history summary').click()
  await page.locator('.ct-files summary').click()
  await expect(page.locator('.ct-files')).toContainText('--after-revocation')
  await expect(page.getByRole('status')).toContainText('Review required · B, C')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.getByRole('button', { name: 'DE', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Suche ab' })).toHaveValue('C')
  await expect(page.getByRole('status')).toContainText('Erneut zu prüfen · B, C')
  await expect(page.locator('.ct-history pre')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.getByRole('combobox', { name: 'Prüffall' }).selectOption('scope')
  await expect(page.getByRole('status')).toContainText('SCOPE · EgrLimit')
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  expect(requests).toEqual([])
})

test('E7 · standalone trace keeps a workbench draft intact', async ({ page }) => {
  await page.goto('./?view=editor&lang=en')
  const draft = page.getByRole('textbox', { name: 'Comment', exact: true })
  await draft.fill('Working on the baseline')
  await page.getByRole('button', { name: 'Pilot & evidence', exact: true }).click()
  await page.getByRole('link', { name: /^One order, two vehicle configurations$/ }).click()
  const guide = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(guide.getByRole('status')).toContainText('Order traced · CR-291')
  await guide.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(draft).toHaveValue('Working on the baseline')
})
