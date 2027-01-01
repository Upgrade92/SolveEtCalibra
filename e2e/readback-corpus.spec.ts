import { test, expect, type Page } from '@playwright/test'
import { readFile, readdir } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import axe from 'axe-core'

const route = './?contract=e7&corpus=1&lang='
const root = 'examples/e7/readback-corpus/'
const dir = root + 'files/'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  const item = await event
  const path = await item.path()
  return { path, data: await readFile(path), name: item.suggestedFilename() }
}
async function accessible(page: Page) {
  await page.evaluate(axe.source)
  const check = await page.evaluate(async () => {
    const results = await (window as Window & { axe?: typeof axe }).axe!.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      issues: results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    }
  })
  expect(check).toEqual({ overflow: 0, issues: [] })
}

test('RC-31 · public corpus, CLI and browser agree, including original binary', async ({
  page,
}) => {
  await page.goto(route + 'de')
  await expect(page).toHaveTitle('SolveEtCalibra · Rücklesungen bündeln')
  const status = page.getByRole('status')
  await expect(status).toContainText('3 / 3 Läufe bestanden')
  await expect(status).toContainText('31 / 31')
  await expect(page.getByText('Feldabnahme offen', { exact: true })).toBeVisible()
  const slots = page.getByRole('list', { name: 'Einzelprüfungen' }).getByRole('listitem')
  await expect(slots).toHaveCount(3)
  for (const [index, count] of [11, 6, 14].entries())
    await expect(slots.nth(index)).toContainText(count + ' / ' + count)
  await page.locator('summary').click()
  for (const path of [
    root + 'corpus.sha256',
    dir + 'corpus.json',
    dir + '03.bin',
    dir + '02.cdfx',
  ]) {
    const name = path.split('/').pop()!
    const output = await download(page, name)
    expect(output.name).toBe(name)
    expect(output.data.equals(await readFile(path))).toBe(true)
  }
  const cli = spawnSync(
    process.execPath,
    ['scripts/check-readback-corpus.mjs', root + 'corpus.sha256', dir],
    { encoding: 'utf8' },
  )
  expect(cli.status, cli.stderr).toBe(0)
  const report = await download(page, 'Befund als JSON speichern')
  expect(report.name).toBe('SolveEtCalibra-E7.1c.json')
  expect(JSON.parse(report.data.toString())).toEqual(JSON.parse(cli.stdout))
  await accessible(page)
})

test('RC-31 · five counterexamples block success, including two compensating errors', async ({
  page,
}) => {
  await page.goto(route + 'de')
  const status = page.getByRole('status')
  for (const [name, code, count] of [
    ['Pflichtlauf fehlt', 'MISSING', '25 / 31'],
    ['Umbenannte Kopie', 'SOURCE', '25 / 31'],
    ['Andere Version', 'TOOL', '25 / 31'],
    ['Falsche Zähler', 'COUNT', '14 / 31'],
    ['Achse verschoben', 'DIFFERENCE · axes', '30 / 31'],
  ] as const) {
    await button(page, name).press('Enter')
    await expect(status).toContainText(code)
    await expect(status).toContainText(count)
    await expect(status).toContainText('Prüfung nicht bestanden')
  }
  await button(page, 'EN').click()
  await expect(page).toHaveTitle('SolveEtCalibra · Check readback corpus')
  await expect(button(page, 'Shifted axis')).toHaveAttribute('aria-current', 'true')
  await expect(status).toContainText('2 / 3 runs passed')
  await expect(
    page.getByRole('list', { name: 'Individual checks' }).getByRole('listitem').last(),
  ).toContainText('13 / 14')
  await accessible(page)
  await button(page, 'Three sources').click()
  await expect(status).toContainText('31 / 31')
  await expect(status).not.toContainText('DIFFERENCE')
})

test('RC-31 · local files at 320px, offline, switch language and replace selection', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 820 })
  await page.goto(route + 'en#project=missing')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  const status = page.getByRole('status')
  await expect(status).toContainText('31 / 31')
  await accessible(page)
  const outbound: string[] = []
  page.on('request', (req) => {
    if (
      req.method() !== 'GET' ||
      (!req.url().startsWith('blob:') && !req.url().includes('/assets/'))
    )
      outbound.push(req.url())
  })
  await page.getByRole('combobox', { name: 'Select test case' }).selectOption('local')
  await expect(button(page, 'Save findings as JSON')).toHaveCount(0)
  const sources = (await readdir(dir)).reverse().map((f) => dir + f)
  const shifted = sources.map((p) => p.replace(/files\/(03\.(receipt|capture)\.json)$/, 'shift/$1'))
  await page.getByLabel('Separate digest').setInputFiles(root + 'corpus.sha256')
  await page.getByLabel('Corpus and originals').setInputFiles(shifted)
  await expect(status).toContainText('30 / 31')
  await expect(page.locator('summary')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText('LAB')
  const before = await download(page, 'Save findings as JSON')
  await button(page, 'DE').click()
  await expect(status).toContainText('DIFFERENCE · axes')
  expect((await download(page, 'Befund als JSON speichern')).data.equals(before.data)).toBe(true)
  await accessible(page)
  const picker = page.getByLabel('Korpus und Originale')
  await picker.setInputFiles(sources)
  await expect(status).toContainText('31 / 31')
  await picker.setInputFiles(sources.filter((s) => !s.includes('/02.')))
  await expect(status).toContainText('MISSING')
  await expect(status).toContainText('25 / 31')
  await picker.setInputFiles([])
  await expect(button(page, 'Befund als JSON speichern')).toHaveCount(0)
  await expect(status).not.toContainText('25 / 31')
  expect(outbound).toEqual([])
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
})
