import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import tasks from '../contracts/e7/pilot-tasks.json' with { type: 'json' }
import answers from '../contracts/e7/pilot-key.json' with { type: 'json' }

const route = './?contract=e7&pilot=1&lang='
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function download(page: Page, name: string, expected: string) {
  const pending = page.waitForEvent('download')
  await button(page, name).click()
  const file = await pending
  expect(file.suggestedFilename()).toBe(expected)
  const path = await file.path()
  return { path, data: JSON.parse(await readFile(path, 'utf8')) }
}

test('E7 · two complete team sessions keep an abort and a false confirmation in the same report as the CLI', async ({
  page,
}) => {
  test.setTimeout(90000)
  await page.goto(route + 'de')
  const paths: string[] = []
  for (const team of ['north', 'south'] as const) {
    await button(page, team === 'north' ? 'Team Nord' : 'Team Süd').click()
    for (const [i, task] of tasks.schedule[team].entries()) {
      await button(page, i ? 'Nächsten Fall öffnen' : 'Ersten Fall öffnen').click()
      await expect(page.locator('.pt-bar strong')).toContainText(task.id)
      await expect(page.getByText('Sollbefund', { exact: true })).toHaveCount(0)
      if (task.method === 'baseline') {
        await expect(button(page, 'Archiv')).toHaveAttribute('aria-pressed', 'true')
        await button(page, 'Rückmeldung').click()
        await expect(page.getByRole('columnheader', { name: 'Archiv' })).toHaveCount(0)
      } else {
        await expect(page.getByRole('columnheader', { name: 'Archiv' })).toBeVisible()
      }
      await expect(page.getByRole('columnheader', { name: 'Rückmeldung' })).toBeVisible()
      if (team === 'north' && i === 0) {
        await button(page, 'Abbrechen').click()
        await expect(button(page, 'Abbruch festhalten')).toBeDisabled()
        await page.getByRole('combobox').selectOption('missing')
        await page.locator('[name=manual]').fill('2')
        await button(page, 'Abbruch festhalten').click()
      } else {
        const answer = answers.find((a) => a.id === task.id)!
        await button(page, answer.stand).click()
        for (const v of answer.vehicles) await button(page, 'Fahrzeug ' + v).click()
        if (answer.decision === 'accept' || (team === 'north' && i === 1))
          await button(page, 'Ja').click()
        else {
          await button(page, 'Nein').click()
          await page.getByRole('combobox').selectOption(answer.reason)
        }
        await button(page, 'Befund festhalten').click()
      }
      await expect(page.locator('.pt-break')).toContainText('Erfasst · ' + (i + 1) + '/12')
      await expect(page.locator('.pt-output')).toHaveCount(0)
    }
    const { path, data } = await download(
      page,
      'Teamdatei speichern',
      'pilot-TRIAL-01-' + team + '.json',
    )
    expect(data.entries).toHaveLength(12)
    expect(JSON.stringify(data)).not.toMatch(/expected|correct|falseAccept|comparison/)
    paths.push(path)
    await button(page, 'Zur Startseite').click()
  }
  await button(page, 'Abgaben auswerten').click()
  const files = page.locator('input[type=file]')
  await files.setInputFiles(paths.slice(0, 1))
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('.pt-output')).toHaveCount(0)
  await files.setInputFiles(paths)
  const status = page.getByRole('status')
  await expect(status).toContainText('Zeitvergleich gesperrt')
  await expect(status).toContainText('22/24')
  await expect(status).toContainText('Falsche Bestätigungen · 1')
  await expect(status).toContainText('Abbrüche · 1')
  await expect(page.locator('.pt-output')).not.toContainText('Median')
  await expect(page.locator('.pt-output details tbody tr')).toHaveCount(24)
  await page.locator('.pt-output summary').first().click()
  await expect(page.getByText('Abbrechen · Angaben fehlen')).toBeVisible()
  const report = await download(page, 'Auswertung speichern', 'pilot-review-TRIAL-01.json')
  expect(report.data.manual).toBe(2)
  expect(report.data).not.toHaveProperty('comparison')
  const cli = spawnSync(process.execPath, ['scripts/check-pilot.mjs', ...paths], {
    encoding: 'utf8',
  })
  expect(cli.status).toBe(2)
  expect(report.data).toEqual(JSON.parse(cli.stdout))
})

test('E7 · repeated team is rejected, both synthetic files reveal all answers and the training threshold', async ({
  page,
}) => {
  await page.goto(route + 'en')
  await button(page, 'Review submissions').click()
  const files = page.locator('input[type=file]')
  const north = 'examples/e7/pilot-north.json'
  const buffer = await readFile(north)
  await files.setInputFiles(
    ['one', 'two'].map((name) => ({ name: name + '.json', mimeType: 'application/json', buffer })),
  )
  await expect(page.getByRole('alert')).toContainText('different teams')
  await expect(page.locator('.pt-output')).toHaveCount(0)
  await files.setInputFiles(['examples/e7/pilot-south.json', north])
  const status = page.getByRole('status')
  await expect(status).toContainText('Exercise target met')
  await expect(status).toContainText('24/24')
  await expect(status).toContainText('30 %')
  await expect(page.locator('.pt-output')).toContainText('100 s')
  await expect(page.locator('.pt-output')).toContainText('70 s')
  await button(page, 'DE').click()
  await expect(status).toContainText('Übungsziel erreicht')
  await button(page, 'Andere Abgaben prüfen').click()
  await expect(page.locator('.pt-output')).toHaveCount(0)
})

test('E7 · cold offline entry, active timer, language switch and saved abort survive on mobile', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('./?contract=e7&trace=1&lang=en')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Pilot trial' }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · Pilot trial')
  await page.getByRole('textbox').fill('x')
  await expect(button(page, 'Open first case')).toBeDisabled()
  await page.getByRole('textbox').fill('test-30')
  await button(page, 'Team South').click()
  await button(page, 'Open first case').click()
  await expect(page.locator('.pt-bar')).toContainText('K-364')
  const opened = () =>
    page.evaluate(() => JSON.parse(sessionStorage.getItem('SolveEtCalibra.pilot.v1')!).openedAt)
  const time = await opened()
  expect(time).toBeGreaterThan(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Team South · TEST-30' })).toBeVisible()
  expect(await opened()).toBe(time)
  await button(page, 'No').click()
  await button(page, 'Vehicle A').click()
  await page.getByRole('combobox').selectOption('axes')
  await page.locator('[name=questions]').fill('3')
  await button(page, 'DE').click()
  await expect(button(page, 'Fahrzeug A')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('combobox')).toHaveValue('axes')
  await expect(page.locator('[name=questions]')).toHaveValue('3')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await button(page, 'Abbrechen').click()
  await page.getByRole('combobox').selectOption('technical')
  await page.locator('[name=waitSeconds]').fill('3600')
  await button(page, 'Abbruch festhalten').click()
  await expect(page.getByRole('alert')).toContainText('Wartezeit')
  await page.locator('[name=waitSeconds]').fill('0')
  await button(page, 'Abbruch festhalten').click()
  await expect(page.locator('.pt-break')).toContainText('Abbrüche · 1')
  await page.reload()
  await expect(page.locator('.pt-break')).toContainText('Abbrüche · 1')
  expect(await opened()).toBeNull()
  await button(page, 'Nächsten Fall öffnen').click()
  await expect(page.locator('.pt-bar')).toContainText(tasks.schedule.south[1]!.id)
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
})

test('E7 · workbench draft survives a pilot visit, invalid saved runs cannot be resumed or graded', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=en')
  const draft = page.getByRole('textbox', { name: 'Comment', exact: true })
  await draft.fill('Do not lose this draft')
  await page.getByRole('button', { name: 'Pilot & evidence', exact: true }).click()
  await page.getByRole('link', { name: /^Pilot trial$/ }).click()
  const guide = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(button(guide, 'Open first case')).toBeVisible()
  await guide.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(draft).toHaveValue('Do not lose this draft')
  await page.goForward()
  await expect(button(guide, 'Open first case')).toBeVisible()
  await guide.evaluate(() => sessionStorage.setItem('SolveEtCalibra.pilot.v1', '{}'))
  await guide.reload()
  await expect(guide.getByRole('alert')).toContainText('invalid')
  await expect(button(guide, 'Open first case')).toHaveCount(0)
  await expect(button(guide, 'Review submissions')).toHaveCount(0)
})
