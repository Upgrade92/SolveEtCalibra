import { test, expect, type Page } from '@playwright/test'
import { readFile, mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import axe from 'axe-core'

const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const input = (page: Page) => page.getByRole('dialog').locator('input[type=file]')
const path = 'examples/a2l/'
const set = ['workshop.a2l', 'module.inc', 'parameters.inc', 'scales.inc'].map((p) => path + p)
const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
const entry = (name: string, text: string) => ({
  name,
  mimeType: 'text/plain',
  buffer: Buffer.from(text),
})
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await btn(page, name).click()
  return readFile(await (await event).path())
}
async function confirm(page: Page) {
  const dlg = page.getByRole('dialog')
  await dlg.getByLabel('Kommentar').fill('A2L.01')
  await btn(page, 'Import übernehmen').click()
  await expect(dlg).toHaveCount(0)
}

test('A2L.01 · preview, editable values and exact source downloads after reload', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  await btn(page, 'Import').click()
  await input(page).setInputFiles(set)
  const dlg = page.getByRole('dialog')
  await expect(dlg).toContainText('11 Parameter eingelesen')
  await expect(dlg.getByLabel('A2L-Hauptdatei')).toHaveValue('workshop.a2l')
  await dlg.getByText('Quellen und Prüfsummen (4)').click()
  await expect(dlg).toContainText('module.inc:4:1 → parameters.inc')
  for (const name of set) await expect(dlg).toContainText(digest(await readFile(name)))
  await expect(dlg.getByRole('textbox', { name: 'xCU', exact: true })).toHaveValue('ECU')
  await confirm(page)
  await expect(page.locator('.source-origin')).toContainText('parameters.inc · Zeile 1')
  await btn(page, 'Import').click()
  await input(page).setInputFiles('examples/e4/values.hex')
  await confirm(page)
  await page.getByLabel('Parameter suchen').fill('Torque[4]')
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('300')
  await expect(page.locator('.source-origin')).toContainText('parameters.inc · Zeile 1')
  await page.reload()
  await page.getByLabel('Aktive Variante').selectOption('Neu')
  await btn(page, 'Export').click()
  await dlg.getByText('Quellen und Prüfsummen (4)').click()
  const flat = await download(page, 'ASAM A2L')
  expect(flat.toString()).not.toContain('/include')
  expect(flat.toString()).toContain('/begin CHARACTERISTIC Torque')
  await expect(dlg.locator('.a2l-trace')).toContainText(digest(flat))
  for (const name of set)
    expect(await download(page, 'Original speichern · ' + name.slice(path.length))).toEqual(
      await readFile(name),
    )
})
test('A2L.01 · failed imports invalidate previews and preserve the original draft', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=en')
  const raw = page.getByLabel('Raw value', { exact: true })
  await raw.fill('847')
  await btn(page, 'Import').click()
  const dlg = page.getByRole('dialog')
  await input(page).setInputFiles(set)
  await expect(dlg.locator('.a2l-trace')).toContainText('ECU')
  await input(page).setInputFiles(set.slice(0, 3))
  await expect(dlg.getByRole('alert')).toContainText('A2L_MISSING: module.inc:3:1 → scales.inc')
  await expect(dlg.locator('.a2l-trace')).toHaveCount(0)
  await expect(dlg.getByRole('textbox', { name: 'Comment' })).toHaveCount(0)
  await input(page).setInputFiles([
    entry('workshop.a2l', await readFile(set[0]!, 'utf8')),
    entry('module.inc', '/include workshop.a2l'),
  ])
  await expect(dlg.getByRole('alert')).toContainText('Circular reference')
  await dlg.getByRole('button', { name: 'DE', exact: true }).click()
  await expect(dlg.getByRole('alert')).toContainText('Zyklischer Verweis')
  await btn(page, 'Schließen').click()
  await expect(raw.or(page.getByLabel('Rohwert', { exact: true }))).toHaveValue('847')
})
test('A2L.01 · folder paths, master and multi-module selection are explicit', async ({ page }) => {
  const dir = await mkdtemp(join(tmpdir(), 'sec-includes-'))
  try {
    await mkdir(join(dir, 'parts'))
    await writeFile(
      join(dir, 'main.a2l'),
      '/begin PROJECT P ""\n/include "parts/m.a2l"\n/end PROJECT',
    )
    await writeFile(
      join(dir, 'parts/m.a2l'),
      ['One', 'Two']
        .map((m) => '/begin MODULE ' + m + ' ""\n/include common.inc\n/end MODULE')
        .join('\n'),
    )
    await writeFile(
      join(dir, 'parts/common.inc'),
      '/begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT\n/begin CHARACTERISTIC X "Speed" VALUE 0 L 0 NO_COMPU_METHOD 0 255 /end CHARACTERISTIC',
    )
    await page.goto('./?view=editor&lang=de')
    await btn(page, 'Import').click()
    const dlg = page.getByRole('dialog')
    await dlg.getByText('Mehrere A2L-Dateien · /include').click()
    await btn(page, 'Zur Ordnerauswahl wechseln').click()
    await input(page).setInputFiles(dir)
    await expect(dlg.getByLabel('A2L-Hauptdatei')).toHaveValue('')
    await dlg.getByLabel('A2L-Hauptdatei').selectOption('main.a2l')
    await expect(dlg.getByLabel('A2L-Modul')).toHaveValue('')
    await dlg.getByLabel('A2L-Modul').selectOption('Two')
    await expect(dlg.locator('.a2l-trace')).toContainText('A2L-Dateisatz · Two')
    await confirm(page)
    await expect(page.locator('.source-origin')).toContainText('parts/common.inc · Zeile 2')
    await btn(page, 'Export').click()
    const text = (await download(page, 'ASAM A2L')).toString()
    expect(text).toContain('MODULE Two')
    expect(text).not.toContain('MODULE One')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
test('A2L.01 · built-in set is accessible at 320px and needs no external files', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('./?view=editor&lang=en')
  await btn(page, 'Import').click()
  const dlg = page.getByRole('dialog')
  await dlg.getByText('Multiple A2L files · /include').click()
  await btn(page, 'Preview four sample files').click()
  await dlg.getByText('Sources and checksums (4)').click()
  await expect(dlg).toContainText('Include order')
  await page.evaluate(axe.source)
  const report = await page.evaluate(async () => {
    const dialog = document.querySelector('dialog')!
    const result = await (window as Window & { axe?: typeof axe }).axe!.run(dialog, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return {
      overflow: dialog.scrollWidth - dialog.clientWidth,
      issues: result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    }
  })
  expect(report).toEqual({ overflow: 0, issues: [] })
})
