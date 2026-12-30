import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import axe from 'axe-core'

const route = './?contract=e7&readback=1&lang='
const dir = 'examples/e7/readback/'
const pin = dir + 'plan.sha256'
const originals = [
  dir + 'plan.json',
  'examples/a2l-std/torque.a2l',
  'examples/a2l-std/torque.hex',
  dir + 'transfer.cdfx',
]
const set = (prefix = '') => [
  ...originals,
  dir + prefix + 'receipt.json',
  dir + prefix + 'capture.json',
]
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function download(page: Page, name: string) {
  return test.step('Download ' + name, async () => {
    const trigger = button(page, name)
    await trigger.scrollIntoViewIfNeeded()
    const [file] = await Promise.all([page.waitForEvent('download'), trigger.click()])
    const path = await file.path()
    return { path, name: file.suggestedFilename(), bytes: await readFile(path) }
  })
}
async function accessible(page: Page) {
  const result = await page.evaluate(async () => {
    const results = await (window as Window & { axe?: typeof axe }).axe!.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      issues: results.violations.map((v) => v.id),
    }
  })
  expect(result).toEqual({ overflow: 0, issues: [] })
}

// A trial gets its own browser context and download directory. Each must
// independently supply all seven files to the CLI.
for (const prefix of ['', 'swapped.']) {
  test(
    'E7.1a · browser and CLI agree on all downloads for ' +
      (prefix ? 'swapped axes' : 'the reference run'),
    async ({ page }) => {
      await page.goto(route + 'de')
      await expect(page).toHaveTitle('SolveEtCalibra · Gegenimport prüfen')
      const status = page.getByRole('status')
      await expect(status).toContainText('11 / 11')
      await expect(page.getByText('Feldabnahme offen', { exact: true })).toBeVisible()
      await expect(page.getByRole('combobox', { name: 'Zelle auswählen' })).toHaveValue('Torque[4]')
      await page.evaluate(axe.source)
      await accessible(page)
      if (prefix) {
        await button(page, 'Achsen vertauscht').click()
        await expect(status).toContainText('AXES')
        await expect(status).toContainText('10 / 11')
        const axes = page.getByRole('row', { name: /^Achsen/ }).getByRole('cell')
        await expect(axes.first()).toContainText(/X · Engine.*Y · Air/)
        await expect(axes.last()).toContainText(/X · Air.*Y · Engine/)
      }
      await expect(page.getByRole('cell', { name: '300', exact: true })).toHaveCount(4)
      await page.locator('summary').click()
      const paths = []
      for (const path of [pin, ...set(prefix)]) {
        const name = path.split('/').pop()!.replace('swapped.', '')
        const file = await download(page, name)
        expect(file.name).toBe(name)
        expect(file.bytes.equals(await readFile(path))).toBe(true)
        paths.push(file.path)
      }
      const cli = spawnSync(process.execPath, ['scripts/check-readback.mjs', ...paths], {
        encoding: 'utf8',
      })
      expect(cli.status, cli.stderr).toBe(prefix ? 2 : 0)
      const downloadReport = await download(page, 'Prüfbericht speichern')
      expect(JSON.parse(downloadReport.bytes.toString())).toEqual(JSON.parse(cli.stdout))
    },
  )
}
test('E7.1a · demonstrate missing raw values, wrong addresses and echoes without stale results', async ({
  page,
}) => {
  await page.goto(route + 'en')
  const status = page.getByRole('status')
  for (const [name, code] of [
    ['Missing raw value', 'RAW'],
    ['Address shifted', 'ADDRESS'],
    ['Handoff returned', 'ECHO'],
  ] as const) {
    await button(page, name).click()
    await expect(status).toContainText(code)
    await expect(page.getByRole('table')).toHaveCount(code === 'ADDRESS' ? 1 : 0)
    if (code === 'ADDRESS')
      await expect(page.getByRole('row', { name: /^Address/ })).toContainText(
        /0x00010008.*0x0001000A/,
      )
    const report = JSON.parse((await download(page, 'Save report')).bytes.toString())
    expect(report).toMatchObject({ ok: false, fieldAcceptance: 'open', issue: { code } })
  }
  await button(page, 'Reference run').click()
  await expect(status).toContainText('All cells match')
  await expect(page.getByRole('link', { name: 'Calibration round trip' })).toHaveAttribute(
    'href',
    './?contract=e7&roundtrip=1&lang=en',
  )
})
test('E7.1a · local evidence requires the separate pin and all six files, never substitutes examples', async ({
  page,
}) => {
  await page.goto(route + 'de')
  const status = page.getByRole('status')
  await expect(status).toContainText('11 / 11')
  await button(page, 'Eigene Dateien prüfen').click()
  const choose = page.getByLabel(/Sechs Dateien/),
    digest = page.getByLabel(/Separat gesicherte/)
  await choose.setInputFiles(set().reverse())
  await expect(status).toContainText('Beide Eingaben')
  await expect(button(page, 'Prüfbericht speichern')).toHaveCount(0)
  await digest.setInputFiles(pin)
  await expect(status).toContainText('11 / 11')
  await choose.setInputFiles([...originals, set()[4]!, set('swapped.')[5]!])
  await expect(status).toContainText('BINDING')
  await expect(page.getByRole('table')).toHaveCount(0)
  await choose.setInputFiles(set('swapped.'))
  await expect(status).toContainText('AXES')
  await digest.setInputFiles({
    name: 'other.sha256',
    mimeType: 'text/plain',
    buffer: Buffer.from('0'.repeat(64)),
  })
  await expect(status).toContainText('PIN')
  await digest.setInputFiles(pin)
  await choose.setInputFiles([...originals, dir + 'receipt.json', dir + 'swapped.receipt.json'])
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(button(page, 'Prüfbericht speichern')).toHaveCount(0)
  await choose.setInputFiles(set().slice(1))
  await expect(page.getByRole('alert')).toBeVisible()
  await button(page, 'Referenzlauf').click()
  await expect(status).toContainText('11 / 11')
  await button(page, 'Eigene Dateien prüfen').click()
  await expect(status).toContainText('Beide Eingaben')
})
test('E7.1a · cold offline at 320 px retains files, selected cell, report and language independence', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 820 })
  await page.goto(route + 'en#project=absent')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('status')).toContainText('11 / 11')
  await page.evaluate(axe.source)
  const network: string[] = []
  page.on('request', (req) => network.push(req.url()))
  await page.getByRole('combobox', { name: 'Select test case' }).selectOption('local')
  await accessible(page)
  await page.getByLabel(/Separately retained/).setInputFiles(pin)
  await page.getByLabel(/Select six/).setInputFiles(set('swapped.'))
  await expect(page.getByRole('status')).toContainText('AXES')
  await page.getByRole('combobox', { name: 'Select cell' }).selectOption('Torque.X[1]')
  await page.locator('summary').click()
  const before = await download(page, 'Save report')
  expect(JSON.parse(before.bytes.toString()).hashes.capture).toBe(
    createHash('sha256')
      .update(await readFile(dir + 'swapped.capture.json'))
      .digest('hex'),
  )
  await button(page, 'DE').click()
  await expect(page.getByRole('combobox', { name: 'Zelle auswählen' })).toHaveValue('Torque.X[1]')
  await expect(page.getByRole('status')).toContainText('AXES')
  await expect(page.locator('details')).toHaveAttribute('open', '')
  await accessible(page)
  expect((await download(page, 'Prüfbericht speichern')).bytes.equals(before.bytes)).toBe(true)
  expect(network.filter((url) => !url.startsWith('blob:'))).toEqual([])
})
