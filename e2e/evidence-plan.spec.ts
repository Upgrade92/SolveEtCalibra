import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import axe from 'axe-core'

const route = './?contract=e7&plan=1&lang='
const base = 'examples/e7/plans/'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function download(page: Page, name: string) {
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, name).click()])
  const path = await file.path()
  return { path, name: file.suggestedFilename(), data: await readFile(path) }
}
async function accessible(page: Page) {
  const result = await page.evaluate(async () => {
    const r = await (window as Window & { axe?: typeof axe }).axe!.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return {
      issues: r.violations.map((v) => v.id),
      overflow: document.documentElement.scrollWidth - innerWidth,
    }
  })
  expect(result).toEqual({ issues: [], overflow: 0 })
}
test('E7.2a · browse the same evidence in both directions and reuse downloaded originals in the CLI', async ({
  page,
}) => {
  await page.goto(route + 'de')
  await expect(page).toHaveTitle('SolveEtCalibra · Nachweiskette prüfen')
  const status = page.getByRole('status')
  await expect(status).toContainText('Nachweiskette vollständig')
  await expect(status).toContainText(/Belege 8.*Zellen 11.*Fahrzeuge 2/)
  const list = page.locator('.ep-route summary')
  await expect(list).toHaveCount(7)
  const heights = await list.evaluateAll((nodes) => nodes.map((el) => el.clientHeight))
  expect(Math.max(...heights)).toBeLessThan(62)
  await expect(list.first()).toContainText('WO-17')
  await expect(list.last()).toContainText('V-17A')
  await expect(page.getByText('280 → 300 Nm')).toBeVisible()
  await page.getByRole('combobox', { name: 'Fahrzeug wählen' }).selectOption('V-17B')
  await button(page, 'Zurück zum Auftrag').press('Enter')
  await expect(list.first()).toContainText('V-17B')
  await expect(list.last()).toContainText('WO-17')
  await button(page, 'EN').click()
  await expect(list.first()).toContainText('V-17B')
  await expect(page.getByRole('combobox', { name: 'Select vehicle' })).toHaveValue('V-17B')
  await expect(page.getByText('Field acceptance open', { exact: true })).toBeVisible()
  await list.first().press('Enter')
  await expect(page.getByText(/^SHA-256 · /).first()).toBeVisible()
  await page.evaluate(axe.source)
  await accessible(page)
  await page.locator('.rb-files summary').click()
  const paths = []
  for (const name of ['plan.sha256', 'plan.json', 'sources.json']) {
    const file = await download(page, name)
    expect(file.name).toBe(name)
    expect(file.data.equals(await readFile(base + 'boreal/' + name))).toBe(true)
    paths.push(file.path)
  }
  const cli = spawnSync(process.execPath, ['scripts/check-evidence-plan.mjs', ...paths], {
    encoding: 'utf8',
  })
  expect(cli.status, cli.stderr).toBe(0)
  const report = JSON.parse((await download(page, 'Save report')).data.toString())
  expect(report).toEqual(JSON.parse(cli.stdout))
  expect(report.routes[1]).toHaveLength(7)
  expect(report.fieldAcceptance).toBe('open')
})
test('E7.2a · same-name swaps, missing and duplicate records leave no route', async ({ page }) => {
  await page.goto(route + 'en')
  const status = page.getByRole('status')
  for (const [name, code] of [
    ['Report swapped', 'CONTEXT'],
    ['Readback missing', 'MISSING'],
    ['Duplicate vehicle', 'DUPLICATE'],
  ] as const) {
    await button(page, 'Solstice · Pump flow').click()
    await expect(page.getByText('144 → 225 l/h')).toBeVisible()
    await expect(status).toContainText(/Cells 2.*Vehicles 1/)
    await button(page, name).click()
    await expect(status).toContainText(code)
    await expect(page.locator('.ep-route')).toHaveCount(0)
    await expect(page.getByText('144 → 225 l/h')).toHaveCount(0)
  }
  const report = JSON.parse((await download(page, 'Save report')).data.toString())
  expect(report).toMatchObject({ ok: false, issue: { code: 'DUPLICATE', stage: 'vehicle' } })
  expect(report).not.toHaveProperty('routes')
})
test('E7.2a · local evidence stays isolated during language, file and offline changes at 320px', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto(route + 'en')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  const cases = page.getByRole('combobox', { name: 'Select test case' })
  await cases.selectOption('local')
  const fields = page.locator('input[type=file]')
  await fields.nth(1).setInputFiles(base + 'solstice/plan.json')
  await fields.nth(2).setInputFiles(base + 'solstice/sources.json')
  const status = page.getByRole('status')
  await expect(status).toContainText('Select all three')
  await button(page, 'DE').click()
  await fields.first().setInputFiles(base + 'solstice/plan.sha256')
  await expect(status).toContainText('Nachweiskette vollständig')
  await expect(page.getByText('144 → 225 l/h')).toBeVisible()
  await page.evaluate(axe.source)
  await accessible(page)
  await fields.nth(2).setInputFiles(base + 'boreal/sources.json')
  await expect(status).toContainText('CONTEXT')
  await expect(page.locator('.ep-route')).toHaveCount(0)
  await accessible(page)
  await fields.nth(2).setInputFiles([])
  await expect(status).toContainText('Alle drei')
  await expect(button(page, 'Prüfbericht speichern')).toHaveCount(0)
  await fields.nth(2).setInputFiles({
    name: 'sources.json',
    mimeType: 'application/json',
    buffer: Buffer.alloc(262145),
  })
  await expect(page.getByRole('alert')).toContainText('256 KiB')
  await page.getByRole('combobox', { name: 'Prüffall wählen' }).selectOption('boreal')
  await expect(status).toContainText('Fahrzeuge 2')
  await accessible(page)
})
