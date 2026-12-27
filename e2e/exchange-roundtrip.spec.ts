import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import example from '../examples/e7/bench-return.json' with { type: 'json' }

async function download(page: Page, name: string, filename: string) {
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name, exact: true }).click()
  const file = await pending
  expect(file.suggestedFilename()).toBe(filename)
  const path = await file.path()
  const bytes = await readFile(path)
  return { bytes, path, hash: createHash('sha256').update(bytes).digest('hex') }
}

const cells = (p: Page, title: string) =>
  p
    .getByRole('row')
    .filter({ has: p.getByRole('rowheader', { name: title, exact: true }) })
    .getByRole('cell')

test('E7 · inspect all eleven calibration cells and verify both file hashes against the CLI', async ({
  page,
}) => {
  await page.goto('./?contract=e7&lang=de')
  await page.getByRole('link', { name: 'Kalibrierdaten im Rundlauf' }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · Kalibrierdaten im Rundlauf')
  const result = page.getByRole('status')
  await expect(result).toContainText('11/11 Elemente geprüft')
  await expect(cells(page, 'Achsen')).toHaveText(Array(2).fill('Speed 1500 rpm → Air 30 °C'))
  const buttons = page.getByRole('region', { name: 'Kennfeld der Übergabe' }).getByRole('button')
  await expect(buttons).toHaveCount(11)
  for (const entry of example.elements) {
    await page.getByRole('button', { name: entry.key + ' ·' }).click()
    await expect(cells(page, 'Rohwert')).toHaveText([String(entry.raw), String(entry.raw)])
    await expect(cells(page, 'Kennung')).toHaveText(Array(2).fill(entry.key + ' → ' + entry.target))
  }
  const transfer = await download(page, 'Übergabe · CDFX', 'bench.cdfx')
  expect(transfer.bytes.equals(await readFile('examples/e7/bench.cdfx'))).toBe(true)
  const mapping = await download(page, 'Zuordnung', 'bench-map.json')
  expect(mapping.bytes.equals(await readFile('contracts/e7/bench-map.json'))).toBe(true)
  for (const [scenario, code, completed] of [
    ['clean', '', 11],
    ['raw', 'RAW', 10],
  ] as const) {
    if (code) {
      await page.getByRole('button', { name: 'Gleicher Text, anderer Rohwert' }).click()
      await expect(result).toContainText('RAW · Band')
      await expect(cells(page, 'Rohwert')).toHaveText(['22', '23'])
      await expect(cells(page, 'Anzeige')).toHaveText(['Hot', 'Hot'])
    }
    const saved = await download(page, 'Rückimport · JSON', 'bench-return-' + scenario + '.json')
    if (!code)
      expect(saved.bytes.equals(await readFile('examples/e7/bench-return.json'))).toBe(true)
    await page.locator('.trip-hashes summary').click()
    await expect(page.locator('.trip-hashes code')).toHaveText([transfer.hash, saved.hash])
    const cli = spawnSync(
      process.execPath,
      ['scripts/check-roundtrip.mjs', transfer.path, saved.path],
      { encoding: 'utf8' },
    )
    expect(cli.status, cli.stderr).toBe(code ? 2 : 0)
    expect(JSON.parse(cli.stdout)).toMatchObject({
      ok: !code,
      checked: completed,
      handoffSha256: transfer.hash,
      returnSha256: saved.hash,
      ...(code ? { issue: { code, key: 'Band' } } : {}),
    })
  }
})

test('E7 · locate changed units, semantics, layout and membership in the return file', async ({
  page,
}) => {
  await page.goto('./?contract=e7&roundtrip=1&lang=de')
  for (const [name, code, expected, actual] of [
    ['Achsen vertauscht', 'AXES', 'Speed 1500 rpm → Air 30 °C', 'Air 30 °C → Speed 1500 rpm'],
    ['Falsche Einheit', 'UNIT', '300 Nm', '300 Nmm'],
    ['Vorzeichen geändert', 'TYPE', 'AXIS_PTS · UWORD · LE', 'AXIS_PTS · SWORD · LE'],
    [
      'Texttabelle verändert',
      'VERBAL',
      '-1 Cold · 0 Off & idle · 1 Drive',
      '-1 Cold · 0 Off · 1 Drive',
    ],
    ['Falsche Zuordnung', 'MAPPING', 'Torque[4] → TQ[1,1]', 'Torque[4] → TQ[3,1]'],
    ['Wert fehlt', 'MISSING', 'Speed[1] → N[1]', 'Fehlt'],
    ['Doppelter Eintrag', 'DUPLICATE', 'Mode → MODE', '2 Einträge'],
    ['Zusätzlicher Eintrag', 'EXTRA', '11', '12'],
    ['Unbekannte Version', 'VERSION', 'bench-ecu/1', 'bench-ecu/2'],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(page.getByRole('status')).toContainText(code)
    const pair =
      code === 'VERSION' || code === 'EXTRA'
        ? page.locator('.trace-compare code')
        : page.locator('tr:has(td.issue) td')
    await expect(pair).toHaveText([expected, actual])
  }
  await page.getByRole('button', { name: 'Referenzlauf', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('11/11 Elemente geprüft')
})

test('E7 · a cold offline comparison keeps selection, hashes and JSON across languages at 320 px', async ({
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
  await page.getByRole('combobox', { name: 'Test case' }).selectOption('axes')
  await expect(page.getByRole('status')).toContainText('AXES · Torque[4]')
  await page.getByRole('button', { name: 'Speed[1] · 1500 rpm' }).press('Enter')
  await page.locator('.trace-detail summary').click()
  await page.locator('.trip-hashes summary').click()
  const hashes = await page.locator('.trip-hashes code').allTextContents()
  expect(hashes).toHaveLength(2)
  const json = page.locator('.trace-detail pre')
  await expect(json).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.getByRole('button', { name: 'DE', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Prüffall' })).toHaveValue('axes')
  await expect(page.getByRole('button', { name: 'Speed[1] · 1500 rpm' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.trip-hashes code')).toHaveText(hashes)
  await expect(json).toBeVisible()
  expect(JSON.parse(await json.innerText())).toEqual(
    example.elements.find((e) => e.key === 'Speed[1]'),
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.getByRole('link', { name: 'ALM-Ereignisse prüfen' }).click()
  await expect(page.getByRole('status')).toContainText('Verlauf konsistent')
  expect(unexpected).toEqual([])
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
})
