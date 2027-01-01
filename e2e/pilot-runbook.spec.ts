import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const route = './?contract=e8&runbook=1&lang='
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const fileInput = (page: Page) => page.locator('input[type=file][accept*="application/json"]')
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  const file = await event
  const path = await file.path()
  return { path, bytes: await readFile(path) }
}
test('P4.34 · navigate from a draft to the failed update, meet the deadline and cross it by one second', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor&lang=de#project=default')
  const raw = page.getByLabel('Rohwert', { exact: true })
  await raw.fill('839')
  await page.getByRole('textbox', { name: 'Kommentar', exact: true }).fill('Versuch 839')
  await page.keyboard.press('Control+k')
  await page.getByRole('searchbox').fill('INC-291')
  await page.getByRole('link', { name: /Störung und Rücknahme/ }).press('Enter')
  await expect(page).toHaveURL(/\?contract=e8&runbook=1&lang=de$/)
  await expect(
    page.getByRole('heading', { name: 'Störung und Rücknahme', exact: true }),
  ).toBeFocused()
  const status = page.getByRole('status')
  await expect(status).toContainText('6/6')
  const events = page.getByRole('list', { name: 'Ereignisfolge' }).getByRole('listitem')
  await expect(events).toHaveCount(6)
  await expect(events.nth(1)).toContainText('0.1.1-rc.1')
  await expect(events.nth(3)).toContainText('PILOT-LEAD → OPS')
  await expect(events.nth(5)).toContainText('0.1.0')
  await button(page, 'Eskalation verspätet').click()
  const slider = page.getByRole('slider')
  await expect(status).toContainText('ESCALATION_LATE')
  await slider.press('ArrowLeft')
  await expect(slider).toHaveValue('180')
  await expect(status).toContainText('6/6')
  await slider.press('ArrowRight')
  await expect(status).toContainText('ESCALATION_LATE')
  await button(page, 'EN').click()
  await expect(page).toHaveTitle('SolveEtCalibra · Incident and rollback')
  await expect(slider).toHaveValue('181')
  await expect(status).toContainText('Step 4')
  await page.getByRole('link', { name: 'Open reference archive' }).click()
  await expect(page.getByRole('status')).toContainText('12/12')
  await page.goBack()
  await expect(slider).toHaveValue('181')
  await expect(status).toContainText('ESCALATION_LATE')
  await page.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(page.getByLabel('Raw value', { exact: true })).toHaveValue('839')
  await expect(page.getByRole('textbox', { name: 'Comment', exact: true })).toHaveValue(
    'Versuch 839',
  )
  expect(context.pages()).toHaveLength(1)
})
test('P4.34 · all seven counterexamples stop in both languages and identify the first mismatch', async ({
  page,
}) => {
  await page.goto(route + 'en')
  const status = page.getByRole('status')
  await expect(status).toContainText('6/6')
  for (const [name, code] of [
    ['Late escalation', 'ESCALATION_LATE'],
    ['Late stop', 'STOP_LATE'],
    ['Missing owner', 'OWNER'],
    ['Swapped times', 'TIME'],
    ['Wrong version', 'VERSION'],
    ['Reused evidence', 'EVIDENCE'],
    ['Blocked archive', 'BLOCKED'],
  ] as const) {
    await button(page, name).click()
    await expect(status).toContainText(code)
    await button(page, 'DE').click()
    await expect(status).toContainText('Abschluss gesperrt')
    await expect(status).toContainText(code)
    await button(page, 'EN').click()
  }
  const protocol = await download(page, 'Save protocol')
  const report = JSON.parse((await download(page, 'Save report')).bytes.toString())
  expect(report).toMatchObject({
    ok: false,
    issue: { code: 'BLOCKED' },
    archiveIssue: 'BLOCKED',
    operatingApproval: null,
  })
  const cli = spawnSync(process.execPath, ['scripts/check-runbook.mjs', protocol.path], {
    encoding: 'utf8',
  })
  expect(cli.status, cli.stderr).toBe(2)
  expect(JSON.parse(cli.stdout)).toEqual(report)
  await button(page, 'Within deadline').click()
  await expect(status).toContainText('6/6')
  await fileInput(page).setInputFiles(protocol.path)
  await expect(status).toContainText('BLOCKED')
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
})
test('P4.34 · portable evidence survives a fresh offline session, matches CLI and clears stale results', async ({
  page,
  browser,
}) => {
  await page.goto(route + 'de')
  const slider = page.getByRole('slider')
  await slider.press('ArrowLeft')
  await expect(slider).toHaveValue('119')
  await expect(page.getByRole('status')).toContainText('6/6')
  const sent = await download(page, 'Protokoll speichern')
  const report = await download(page, 'Bericht speichern')
  const expected = JSON.parse(report.bytes.toString())
  expect(expected).toMatchObject({
    ok: true,
    inputSha256: createHash('sha256').update(sent.bytes).digest('hex'),
    elapsed: { escalateSeconds: 119 },
    operatingApproval: null,
    license: null,
    independentSignature: null,
  })
  const cli = spawnSync(process.execPath, ['scripts/check-runbook.mjs', sent.path], {
    encoding: 'utf8',
  })
  expect(cli.status, cli.stderr).toBe(0)
  expect(JSON.parse(cli.stdout)).toEqual(expected)
  const other = await browser.newContext({ viewport: { width: 320, height: 780 } })
  try {
    const fresh = await other.newPage()
    await fresh.goto('./?contract=e8&archive=1&lang=en')
    await expect.poll(() => fresh.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    await other.setOffline(true)
    await fresh.goto(route + 'en')
    await fresh.getByRole('combobox', { name: 'Scenarios' }).selectOption('version')
    await expect(fresh.getByRole('status')).toContainText('VERSION')
    await fileInput(fresh).setInputFiles(sent.path)
    await expect(fresh.getByRole('status')).toContainText('6/6')
    await expect(fresh.getByText('119 s', { exact: true })).toBeVisible()
    expect((await download(fresh, 'Save report')).bytes.equals(report.bytes)).toBe(true)
    await fresh.getByText('Evidence before and after rollback').click()
    await expect(fresh.getByText(expected.archiveSha256, { exact: true })).toHaveCount(2)
    expect(await fresh.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    for (const buffer of [
      Buffer.from(sent.bytes.toString().replace('CR-291', 'PRIVATE-CUSTOMER')),
      Buffer.alloc(262145),
    ]) {
      await fileInput(fresh).setInputFiles({
        name: 'PRIVATE-CUSTOMER.json',
        mimeType: 'application/json',
        buffer,
      })
      await expect(fresh.getByRole('alert')).toContainText('256 KiB')
      await expect(button(fresh, 'Save report')).toHaveCount(0)
      await expect(fresh.getByText(/PRIVATE-CUSTOMER/)).toHaveCount(0)
      await expect(fresh.getByRole('status')).toHaveCount(0)
      await button(fresh, 'Return to reference').click()
      await expect(fresh.getByRole('status')).toContainText('6/6')
    }
    expect(fresh.workers()).toHaveLength(0)
    expect(await fresh.evaluate(() => indexedDB.databases())).toEqual([])
  } finally {
    await other.close()
  }
})
