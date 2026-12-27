import { test, expect, type Page } from '@playwright/test'
import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import snapshots from '../examples/e6/orion-recovery.json' with { type: 'json' }
import replies from '../examples/e6/orion-responses.json' with { type: 'json' }

async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name, exact: true }).click()
  return event
}

test('E6 · compare four checkpoints against unchanged responses and recheck both downloads', async ({
  page,
}) => {
  await page.goto('./?contract=e6&lang=de')
  await page.getByRole('link', { name: 'Wiederanlauf prüfen' }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · Wiederanlauf prüfen')
  const result = page.getByRole('status')
  await expect(result).toContainText('Wiederanlauf bestätigt · 4/4')
  const stages = page.getByRole('group', { name: 'Prüfzeitpunkte' }).getByRole('button')
  await expect(stages).toHaveCount(4)
  const file = await download(page, 'Antworten speichern')
  expect(file.suggestedFilename()).toBe('orion-responses.json')
  const transcript = await file.path()
  expect(JSON.parse(await readFile(transcript, 'utf8'))).toEqual(replies)
  for (const [name, index, code, row, expected, actual] of [
    ['Verlorener Import', 2, 'MISSING_ENTRY', 'Orion · Importe', '1', '0'],
    ['Doppelte Freigabe', 3, 'DUPLICATE', 'Orion · Freigaben', '1', '2'],
    [
      'Challenge erneut verbraucht',
      3,
      'CHALLENGE_REUSE',
      'Orion · Verbrauch der Challenge',
      '1',
      '2',
    ],
    ['Version zurückgesetzt', 2, 'ROLLBACK', 'Lyra · Version', '3', '2'],
    ['Beleg ausgetauscht', 2, 'BINDING', 'Orion · Beleg', 'proof-042', 'proof-099'],
    ['Konflikt überschrieben', 4, 'BINDING', 'Orion · Version im Konflikt', '8', '9'],
    ['Referenzlauf', 4, '', 'Orion · Version', '9', '9'],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(result).toContainText(
      (code ? 'Erste Abweichung' : 'Wiederanlauf bestätigt') + ' · ' + index + '/4',
    )
    await expect(result).toContainText('18/18 Antworten gültig')
    if (code) await expect(page.locator('.recovery-issue')).toContainText(code)
    await expect(stages.nth(index - 1)).toHaveAttribute('aria-pressed', 'true')
    await expect(
      page
        .getByRole('row')
        .filter({ has: page.getByRole('rowheader', { name: row, exact: true }) })
        .getByRole('cell'),
    ).toHaveText([expected, actual])
    const file = await download(page, 'Zustände speichern')
    const path = await file.path()
    const saved = JSON.parse(await readFile(path, 'utf8'))
    if (code) {
      expect(saved.checkpoints[index - 1]).not.toEqual(snapshots.checkpoints[index - 1])
      saved.checkpoints[index - 1] = snapshots.checkpoints[index - 1]
    }
    expect(saved).toEqual(snapshots)
    if (code === 'DUPLICATE' || !code) {
      expect(file.suggestedFilename()).toBe(
        code ? 'orion-recovery-duplicate.json' : 'orion-recovery-clean.json',
      )
      const cli = spawnSync(
        process.execPath,
        ['scripts/check-conformance.mjs', '--recovery', transcript, path],
        { encoding: 'utf8' },
      )
      expect(cli.status, cli.stderr).toBe(code ? 2 : 0)
      expect(JSON.parse(cli.stdout)).toMatchObject(
        code
          ? { ok: false, checked: 2, issue: { code, phase: 'retried' } }
          : { ok: true, checked: 4 },
      )
    }
  }
})

test('E6 · navigate offline from the response guide and keep the selected state across languages', async ({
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
  await page.goto('./?contract=e6&trace=1&lang=en#project=absent')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Check recovery' }).click()
  await expect(page).toHaveTitle('SolveEtCalibra · Check recovery')
  await page.getByRole('combobox', { name: 'Test case' }).selectOption('rollback')
  await expect(page.getByRole('status')).toContainText('First mismatch · 2/4')
  await expect(
    page.getByRole('row').filter({ hasText: 'Lyra · Version' }).getByRole('cell'),
  ).toHaveText(['3', '2'])
  await page.getByRole('button', { name: /^4 · Final state.*Not checked/ }).press('Enter')
  await page.locator('.trace-detail summary').click()
  await page.getByRole('button', { name: 'DE', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Prüffall' })).toHaveValue('rollback')
  await expect(
    page.getByRole('button', { name: /^4 · Endstand.*Nicht mehr geprüft/ }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.trace-detail pre')).toBeVisible()
  await expect(page.locator('.trace-detail pre')).toHaveText(
    JSON.stringify(snapshots.checkpoints[3], null, 2),
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('link', { name: 'Zum API-Vertrag' }).click()
  await expect(page.getByRole('heading', { name: 'API-Vertrag für Orion GT' })).toBeVisible()
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  expect(unexpected).toEqual([])
})
