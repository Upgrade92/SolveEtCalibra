import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import axe from 'axe-core'

const route = './?contract=e7&package=1&lang='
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

const dir = 'examples/e7/packages/boreal/'
const sourceFiles = [
  dir + 'previous.plan.json',
  dir + 'previous.sources.json',
  base + 'boreal/plan.json',
  base + 'boreal/sources.json',
  dir + 'decisions.json',
]

test('E7.2b · reproducible history and targeted revocation survive a language change', async ({
  page,
}) => {
  await page.goto(route + 'de')
  await expect(page).toHaveTitle('SolveEtCalibra · Nachweispaket & Widerruf')
  const status = page.getByRole('status')
  await expect(status).toContainText('Freigaben reproduziert')
  await expect(status).toContainText(/Dateien 5.*Zellen 22.*Fahrzeuge 3/)
  await page.evaluate(axe.source)
  await accessible(page)
  const past = JSON.parse((await download(page, 'Prüfbericht speichern')).data.toString())
  await button(page, 'Widerruf anwenden').press('Enter')
  await expect(status).toContainText('REVOKED')
  const affected = page.locator('.pkg-affected'),
    excluded = page.locator('.pkg-excluded')
  await expect(affected).toContainText(/V-17A · V-17B.*WO-17.*QA-17.*REL-17A · REL-17B/)
  await expect(excluded).toContainText(/V-16.*WO-16.*QA-16.*REL-16/)
  await page.locator('.pkg-lines summary').first().press('Enter')
  await expect(page.getByText('Freigegeben · 2026-12-28 11:00:00 UTC')).toBeVisible()
  await button(page, 'EN').click()
  await expect(page.getByText('Approved · 2026-12-28 11:00:00 UTC')).toBeVisible()
  await expect(affected).toContainText('Review required')
  await expect(excluded).toContainText('Unaffected by revocation')
  await expect(page.getByText('Field acceptance open', { exact: true })).toBeVisible()
  const now = JSON.parse((await download(page, 'Save report')).data.toString())
  expect(now).toMatchObject({
    ok: false,
    issue: { code: 'REVOKED' },
    history: past.history,
    historySha256: past.historySha256,
    hashes: past.hashes,
  })
  await accessible(page)
  await button(page, 'Replay history').click()
  await expect(status).toContainText('Approvals reproduced')
  await expect(affected).toHaveCount(0)
  expect(JSON.parse((await download(page, 'Save report')).data.toString())).toEqual(past)
})
test('E7.2b · another team replays the downloaded package offline from a clean browser context', async ({
  page,
  browser,
}) => {
  await page.goto(route + 'en')
  const packet = await download(page, 'Save package')
  expect(packet.name).toBe('evidence-package.json')
  await page.getByText('Sample files', { exact: true }).click()
  const [agreement, pin, event] = await (async () => {
    const inputs = []
    for (const name of ['agreement.json', 'revocation.sha256', 'revocation.json']) {
      const file = await download(page, name)
      expect(file.data.equals(await readFile(dir + name))).toBe(true)
      inputs.push(file.path)
    }
    return inputs as [string, string, string]
  })()
  const other = await browser.newContext({ viewport: { width: 320, height: 780 } })
  try {
    const receiver = await other.newPage()
    await receiver.goto(page.url())
    await receiver.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await other.setOffline(true)
    await receiver.reload()
    await receiver.getByRole('combobox', { name: 'Select test case' }).selectOption('receive')
    const status = receiver.getByRole('status')
    await receiver.getByLabel('Evidence package', { exact: true }).setInputFiles(packet.path)
    await expect(status).toContainText('Some inputs are still missing')
    await receiver.getByLabel('Separate agreement').setInputFiles(agreement)
    await expect(status).toContainText('Approvals reproduced')
    await receiver.getByLabel('Revocation digest').setInputFiles(pin)
    await expect(status).toContainText('Some inputs are still missing')
    await expect(button(receiver, 'Save report')).toHaveCount(0)
    await button(receiver, 'DE').click()
    await receiver.getByLabel('Widerrufsmitteilung').setInputFiles(event)
    await expect(status).toContainText('REVOKED')
    await receiver.evaluate(axe.source)
    await accessible(receiver)
    const cli = spawnSync(
      process.execPath,
      ['scripts/check-evidence-package.mjs', agreement, packet.path, pin, event],
      { encoding: 'utf8' },
    )
    expect(cli.status, cli.stderr).toBe(2)
    expect(JSON.parse((await download(receiver, 'Prüfbericht speichern')).data.toString())).toEqual(
      JSON.parse(cli.stdout),
    )
    await receiver.getByLabel('Prüfsumme des Widerrufs').setInputFiles(agreement)
    await expect(status).toContainText('NOTICE')
    await expect(receiver.locator('.pkg-affected,.pkg-lines')).toHaveCount(0)
    await receiver.getByLabel('Nachweispaket', { exact: true }).setInputFiles([])
    await expect(status).toContainText('unvollständig')
  } finally {
    await other.close()
  }
})
test('E7.2b · creation accepts only the agreed file set and matches CLI bytes', async ({
  page,
}) => {
  await page.goto(route + 'en')
  await button(page, 'Create package').click()
  const agreement = dir + 'agreement.json'
  await page.getByLabel('Separate agreement').setInputFiles(agreement)
  const files = page.getByLabel('Plans, sources and decisions')
  await files.setInputFiles([...sourceFiles].reverse())
  await expect(page.getByRole('status')).toContainText('Approvals reproduced')
  await page.locator('.rb-files summary').click()
  await expect(page.getByText(/02.sources.json/)).toBeVisible()
  const cli = spawnSync(process.execPath, [
    'scripts/export-evidence-package.mjs',
    agreement,
    ...sourceFiles,
  ])
  expect(cli.status, cli.stderr.toString()).toBe(0)
  expect((await download(page, 'Save package')).data.equals(cli.stdout)).toBe(true)
  for (const selection of [
    sourceFiles.slice(1),
    [...sourceFiles, dir + 'revocation.json'],
    [sourceFiles[0]!, ...sourceFiles.slice(0, 4)],
  ]) {
    await files.setInputFiles(selection)
    await expect(page.getByRole('alert')).toContainText('Check the selection')
    await expect(button(page, 'Save package')).toHaveCount(0)
  }
  await files.setInputFiles({
    name: 'sources.json',
    mimeType: 'application/json',
    buffer: Buffer.alloc(262145),
  })
  await expect(page.getByRole('alert')).toBeVisible()
})
test('E7.2b · invalid contents stop both export and historical claims', async ({ page }) => {
  await page.goto(route + 'de')
  const status = page.getByRole('status')
  for (const name of ['Zusatzdatei', 'Pflichtquelle fehlt']) {
    await button(page, 'Widerruf prüfen').click()
    await expect(status).toContainText('REVOKED')
    await button(page, name).click()
    await expect(status).toContainText('INVENTORY')
    await expect(page.locator('.pkg-lines,.pkg-groups')).toHaveCount(0)
    await expect(button(page, 'Paket speichern')).toHaveCount(0)
  }
})
