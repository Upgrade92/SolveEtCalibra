import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
const route = './?contract=e8&lang='
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  const file = await event
  const path = await file.path()
  return { path, bytes: await readFile(path) }
}
test('E8 · all six points can be checked with a blocking deviation in both languages', async ({
  page,
}) => {
  await page.goto(route + 'de')
  await expect(page).toHaveTitle('SolveEtCalibra · Pilotübergabe')
  await expect(page.getByRole('status')).toContainText('Übungsakte vollständig')
  await page.getByRole('combobox', { name: 'Datensatz' }).selectOption('deviation')
  await expect(page.getByRole('status')).toContainText('6/6 · DEVIATION')
  await expect(page.getByRole('status')).toContainText('Übergabe gestoppt')
  await button(page, 'EN').click()
  await expect(page).toHaveTitle('SolveEtCalibra · Pilot handoff')
  await expect(page.getByRole('status')).toContainText('6/6 · DEVIATION')
  await expect(page.getByRole('region', { name: 'Deviation' })).toContainText('Unresolved')
  const exit = page.getByRole('article', { name: 'Pilot exit' })
  await exit.locator('summary').click()
  await expect(exit.getByText('Expected evidence · SHA-256')).toBeVisible()
})
test('E8 · form and report match the CLI for every scenario and the blank draft', async ({
  page,
}) => {
  test.setTimeout(90000)
  await page.goto(route + 'en')
  for (const [preset, issue, count] of [
    ['sample', '', 6],
    ['deviation', 'DEVIATION', 6],
    ['missing', 'EVIDENCE', 5],
    ['stale', 'STALE', 5],
    ['limit', '', 6],
    ['rto', 'RTO', 5],
    ['rpo', 'RPO', 5],
    ['image', 'IMAGE', 5],
    ['draft', 'OPEN', 0],
  ] as const) {
    await page.getByRole('combobox', { name: 'Data set' }).selectOption(preset)
    const status = page.getByRole('status')
    await expect(status).toContainText(count + '/6')
    await expect(status).toContainText(issue || 'Exercise file complete')
    const form = await download(page, 'Save form')
    if (preset === 'sample' || preset === 'draft')
      expect(
        form.bytes.equals(
          await readFile(
            'examples/e8/pilot-handoff' + (preset === 'draft' ? '-template' : '') + '.json',
          ),
        ),
      ).toBe(true)
    const report = await download(page, 'Save report')
    const cli = spawnSync(process.execPath, ['scripts/check-handoff.mjs', form.path], {
      encoding: 'utf8',
    })
    expect(cli.status, cli.stderr).toBe(issue ? 2 : 0)
    expect(JSON.parse(report.bytes.toString())).toEqual(JSON.parse(cli.stdout))
  }
})
test('E8 · reconstruct an exercise, replace a drill and recheck just that item', async ({
  page,
}) => {
  await page.goto(route + 'en')
  await button(page, 'Fill in form').click()
  const status = page.getByRole('status')
  await expect(status).toContainText('0/6')
  for (const name of [
    'Change order',
    'Qualification kit',
    'Data rights',
    'Pilot terms',
    'Pilot exit',
  ]) {
    const item = page.getByRole('article', { name, exact: true })
    const checked = item.getByRole('checkbox', { name: 'Checked' })
    await expect(checked).toBeDisabled()
    await item.getByRole('checkbox', { name: 'Link evidence' }).check()
    await checked.check()
  }
  await expect(status).toContainText('5/6')
  const run = page.getByRole('combobox', { name: 'Recovery run' })
  const confirm = page.getByRole('article', { name: 'Restore', exact: true }).getByRole('checkbox')
  await run.selectOption('DR-02')
  await confirm.check()
  await expect(status).toContainText('6/6 · DEVIATION')
  await page.getByRole('checkbox', { name: 'Resolve deviation with FIX-01' }).check()
  await expect(status).toContainText('Exercise file complete')
  await run.selectOption('DR-03')
  await expect(confirm).not.toBeChecked()
  await expect(status).toContainText('5/6')
  await confirm.check()
  await expect(status).toContainText('5/6 · RTO')
  await expect(page.getByText('+1 s over limit')).toBeVisible()
  await run.selectOption('DR-01')
  await confirm.check()
  await expect(status).toContainText('Exercise file complete')
  const completed = await download(page, 'Save form')
  expect(completed.bytes.equals(await readFile('examples/e8/pilot-handoff.json'))).toBe(true)
  await page.locator('input[type=file]').setInputFiles(completed.path)
  await expect(page.getByText('Opened file · Read only')).toBeVisible()
  await expect(status).toContainText('Exercise file complete')
  await expect(page.getByRole('checkbox')).toHaveCount(0)
})
test('E8 · failed import removes stale results, imported forms never replace the tab draft', async ({
  page,
}) => {
  await page.goto(route + 'de')
  await button(page, 'Bogen ausfüllen').click()
  const data = page.getByRole('article', { name: 'Datenrechte' })
  await data.getByRole('checkbox', { name: 'Beleg zuordnen' }).check()
  await data.getByRole('checkbox', { name: 'Geprüft' }).check()
  await expect(page.getByRole('status')).toContainText('1/6')
  const input = page.locator('input[type=file]')
  for (const buffer of [Buffer.from('{"license":"do not echo"}'), Buffer.alloc(262145)]) {
    await input.setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer })
    await expect(page.getByRole('alert')).toContainText('256 KiB')
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect(button(page, 'Prüfbericht speichern')).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText('do not echo')
  }
  await input.setInputFiles('examples/e8/pilot-handoff.json')
  await expect(page.getByRole('status')).toContainText('6/6')
  await button(page, 'EN').click()
  await button(page, 'Fill in form').click()
  await expect(page.getByRole('status')).toContainText('1/6')
  await expect(
    page.getByRole('article', { name: 'Data rights' }).getByRole('checkbox', { name: 'Checked' }),
  ).toBeChecked()
})
test('E8 · launch offline from the kit at 320px and retain recovery state across language and preset changes', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 820 })
  await page.goto('./?contract=e7&kit=1&lang=en')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Pilot handoff' }).click()
  const tab = page
  expect(page.context().pages()).toHaveLength(1)
  await tab.setViewportSize({ width: 320, height: 820 })
  const status = tab.getByRole('status')
  await expect(status).toContainText('6/6')
  expect(await tab.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await button(tab, 'Fill in form').click()
  await tab.getByRole('combobox', { name: 'Recovery run' }).selectOption('DR-04')
  await tab.getByRole('article', { name: 'Restore' }).getByRole('checkbox').check()
  await button(tab, 'DE').click()
  await expect(tab.getByText('+1 s über Ziel')).toBeVisible()
  await tab.getByRole('combobox', { name: 'Datensatz' }).selectOption('sample')
  await expect(status).toContainText('Übungsakte vollständig')
  await button(tab, 'Bogen ausfüllen').click()
  await expect(tab.getByRole('combobox', { name: 'Sicherungslauf' })).toHaveValue('DR-04')
  await expect(
    tab.getByRole('article', { name: 'Rücksicherung' }).getByRole('checkbox'),
  ).toBeChecked()
  expect(await tab.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  expect(await tab.evaluate(() => indexedDB.databases())).toEqual([])
})
test('E8 · opening the handoff does not change an unsaved workbench input', async ({ page }) => {
  await page.goto('./?view=editor&lang=en')
  const draft = page.getByRole('textbox', { name: 'Comment', exact: true })
  await draft.fill('Still working')
  await page.getByRole('button', { name: 'Pilot & evidence', exact: true }).click()
  await page.getByRole('link', { name: /^Pilot handoff$/ }).click()
  const tab = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(tab.getByRole('status')).toContainText('Exercise file complete')
  await tab.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(draft).toHaveValue('Still working')
})
