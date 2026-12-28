import { test, expect, type Page } from '@playwright/test'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function ready(page: Page) {
  await page.goto('./?view=editor')
  await expect(page.getByRole('heading', { name: 'Kalibrierdaten', exact: true })).toBeVisible()
}
test('E01 local edit, persistence, no third parties, export and offline reload', async ({
  page,
  context,
}) => {
  const foreign: string[] = [],
    errors: string[] = []
  page.on('request', (req) => {
    if (/^https?:/.test(req.url()) && new URL(req.url()).hostname !== '127.0.0.1')
      foreign.push(req.url())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await ready(page)
  await page.getByLabel('Rohwert', { exact: true }).fill('821')
  await page.getByLabel('Kommentar', { exact: true }).fill('Versuch Winter')
  await button(page, 'Änderung speichern').click()
  await expect(page.getByText('Versuch Winter').first()).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('821')
  await button(page, 'Audit-Log').click()
  await expect(page.getByText('Versuch Winter').first()).toBeVisible()
  await button(page, 'Export').click()
  const download = page.waitForEvent('download')
  await button(page, 'Projekt als SQLite').click()
  expect((await download).suggestedFilename()).toMatch(/\.sqlite$/)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('821')
  expect(foreign).toEqual([])
  expect(errors).toEqual([])
})
test('E02 E03 E06 wrong checksum and restricted role', async ({ page }) => {
  await ready(page)
  await button(page, 'Import').click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'bad.hex',
    mimeType: 'text/plain',
    buffer: Buffer.from(':0100100001EF\n:00000001FF'),
  })
  await expect(page.getByText(/CHECKSUM/)).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByLabel('Rolle').selectOption('authority')
  await expect(page.getByLabel('Rohwert', { exact: true })).toBeDisabled()
  await button(page, 'Prüfung').click()
  await expect(page.getByText('Grenzwerte', { exact: true }).first()).toBeVisible()
})
test('E08 creates a pinned delta', async ({ page }) => {
  await ready(page)
  await button(page, 'Varianten').click()
  await page.getByLabel('Variantenname').fill('Alpin')
  await page.getByLabel('Kommentar', { exact: true }).fill('Kälte')
  await button(page, 'Variante anlegen').click()
  await expect(page.getByText('Alpin', { exact: true }).first()).toBeVisible()
})
test('mobile layout keeps controls reachable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await ready(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await expect(button(page, 'Änderung speichern')).toBeVisible()
})
test('E04 resolving divergent winter values requires an explicit choice', async ({ page }) => {
  await ready(page)
  await button(page, 'Varianten').click()
  await button(page, 'Vergleichen').click()
  await expect(page.getByText('1 Konflikt', { exact: false })).toBeVisible()
  await page.getByLabel('Kommentar', { exact: true }).last().fill('Winterwert übernehmen')
  await expect(button(page, 'Zusammenführen')).toBeDisabled()
  await page.getByLabel(/IdleSpeed · Basis/).selectOption('B')
  await button(page, 'Zusammenführen').click()
  await expect(page.getByRole('status')).toBeVisible()
  await button(page, 'Kalibrierdaten').click()
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('900')
})
test('E05 schema migration classifies and retains only compatible values', async ({ page }) => {
  await ready(page)
  const source = `/begin PROJECT T "" /begin MODULE VCU ""
 /begin RECORD_LAYOUT L FNC_VALUES 1 UWORD ROW_DIR DIRECT /end RECORD_LAYOUT
 /begin CHARACTERISTIC IdleSpeed "Idle" VALUE 128 L 0 NO_COMPU_METHOD 0 3000 PHYS_UNIT "rpm" /end CHARACTERISTIC
 /begin CHARACTERISTIC NewSpeed "New" VALUE 130 L 0 NO_COMPU_METHOD 0 3000 /end CHARACTERISTIC
 /end MODULE /end PROJECT`
  await button(page, 'Import').click()
  const dialog = page.getByRole('dialog')
  await dialog
    .locator('input[type=file]')
    .setInputFiles({ name: 'new.a2l', mimeType: 'text/plain', buffer: Buffer.from(source) })
  await dialog.getByLabel('Schema verwenden').selectOption('migrate')
  await expect(dialog.getByText(/ADDED/)).toContainText('NewSpeed')
  await dialog.getByLabel('Kommentar').fill('Neuer Softwarestand')
  await button(page, 'Import übernehmen').click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('800')
  await button(page, 'Prüfung').click()
  await expect(page.getByText('MISSING', { exact: true })).toBeVisible()
})
test('E07 approval precedes release and bound vehicle', async ({ page }) => {
  await ready(page)
  await button(page, 'Prüfung').click()
  await page.getByLabel('Kommentar').fill('Pilot allein')
  await expect(button(page, 'Stand freigeben')).toBeDisabled()
  await expect(button(page, 'Review bestätigen')).toBeDisabled()
  await page.getByLabel('Rolle').selectOption('authority')
  await page.getByLabel('Kommentar').fill('Homologationsprüfung')
  await button(page, 'Review bestätigen').click()
  await expect(button(page, 'Review bestätigen')).toHaveCount(0)
  await page.getByLabel('Rolle').selectOption('pilot')
  await page.getByLabel('Kommentar').fill('Pilot nach Review')
  await button(page, 'Stand freigeben').click()
  await expect(page.getByText('Stand freigegeben')).toBeVisible()
  await button(page, 'Fahrzeug').click()
  await page.getByLabel('Fahrzeug-ID').fill('Car24')
  await page.getByRole('checkbox', { name: 'Basis' }).check()
  await page.getByRole('checkbox', { name: 'Getriebe' }).check()
  await page.getByLabel('Kommentar').fill('Bündel 24')
  await button(page, 'Fahrzeug bündeln').click()
  await expect(page.getByRole('heading', { name: 'Car24' })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Freigegeben', { exact: true })).toBeVisible()
})
test('E01 exported SQLite restores only after confirmation', async ({ page }) => {
  await ready(page)
  await button(page, 'Export').click()
  const wait = page.waitForEvent('download')
  await button(page, 'Projekt als SQLite').click()
  const path = await (await wait).path()
  await page.keyboard.press('Escape')
  await page.getByLabel('Rohwert', { exact: true }).fill('850')
  await page.getByLabel('Kommentar').fill('Temporär')
  await button(page, 'Änderung speichern').click()
  await expect(page.getByText('Temporär')).toBeVisible()
  await button(page, 'Import').click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'saved.sqlite',
    mimeType: 'application/octet-stream',
    buffer: (await import('node:fs')).readFileSync(path),
  })
  await expect(page.getByLabel('Wiederherstellungsziel')).toHaveValue('separate')
  await page.getByLabel('Wiederherstellungsziel').selectOption('replace')
  await expect(button(page, 'Import übernehmen')).toBeDisabled()
  await page.getByRole('checkbox').check()
  await button(page, 'Import übernehmen').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('800')
})
test('concurrent writer refuses stale snapshot', async ({ page, context }) => {
  await ready(page)
  const other = await context.newPage()
  await ready(other)
  for (const [tab, x] of [
    [page, '807'],
    [other, '809'],
  ] as const) {
    await tab.getByLabel('Rohwert', { exact: true }).fill(x)
    await tab.getByLabel('Kommentar').fill('Konflikt ' + x)
    await button(tab, 'Änderung speichern').click()
    if (tab === page) await expect(tab.getByText('Konflikt 807')).toBeVisible()
  }
  await expect(other.getByRole('alert')).toContainText('STALE')
  await other.reload()
  await expect(other.getByLabel('Rohwert', { exact: true })).toHaveValue('807')
})
test('IndexedDB fallback persists without OPFS', async ({ page, context }) => {
  await context.route('**/engine.worker-*.js', async (route) => {
    const res = await route.fetch()
    const js =
      'Object.defineProperty(navigator.storage, "getDirectory", {value:undefined});\n' +
      (await res.text())
    await route.fulfill({ response: res, body: js })
  })
  await ready(page)
  await expect(page.getByText('IndexedDB · SQLite WASM')).toBeVisible()
  await page.getByLabel('Rohwert', { exact: true }).fill('817')
  await page.getByLabel('Kommentar').fill('Fallback')
  await button(page, 'Änderung speichern').click()
  await expect(page.getByText('Fallback', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('817')
})
test('E04 large merge partitions work across workers and E02 imports valid HEX', async ({
  page,
}) => {
  await ready(page)
  const type = 'text/plain'
  async function upload(name: string, text: string) {
    await button(page, 'Import').click()
    const d = page.getByRole('dialog')
    await d
      .locator('input[type=file]')
      .setInputFiles({ name, mimeType: type, buffer: Buffer.from(text) })
    await d.getByLabel('Kommentar').fill('Lasttest')
    await button(page, 'Import übernehmen').click()
    await expect(d).toHaveCount(0)
  }
  await upload(
    'array.a2l',
    `/begin PROJECT T "" /begin MODULE VCU ""
 /begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT
 /begin CHARACTERISTIC T "Array" VAL_BLK 0 L 0 NO_COMPU_METHOD 0 255 MATRIX_DIM 1024 /end CHARACTERISTIC
 /end MODULE /end PROJECT`,
  )
  const lines = Array.from({ length: 32 }, (_, i) => {
    const offset = i * 32,
      check = (256 - ((32 + (offset >> 8) + (offset & 255)) & 255)) & 255
    return (
      ':20' +
      offset.toString(16).padStart(4, '0') +
      '00' +
      '00'.repeat(32) +
      check.toString(16).padStart(2, '0')
    )
  })
  await upload('test.hex', [...lines, ':00000001FF'].join('\n'))
  await button(page, 'Varianten').click()
  await page.getByLabel('Variantenname').fill('Large')
  await page.getByLabel('Kommentar').first().fill('groß')
  await button(page, 'Variante anlegen').click()
  await expect(page.getByText('Large', { exact: true }).first()).toBeVisible()
  await button(page, 'Vergleichen').click()
  await expect(page.getByText(/1024 eindeutige Werte/)).toBeVisible()
})
test('A2L module selection isolates overlapping address spaces', async ({ page }) => {
  await ready(page)
  await button(page, 'Import').click()
  const module = (name: string) => `/begin MODULE ${name} ""
 /begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT
 /begin CHARACTERISTIC Point "${name} Wert" VALUE 0 L 0 NO_COMPU_METHOD 0 255 /end CHARACTERISTIC
 /end MODULE`
  const doc = '/begin PROJECT Sample "" ' + module('Motor') + ' ' + module('Box') + ' /end PROJECT'
  const dialog = page.getByRole('dialog')
  await dialog
    .locator('input[type=file]')
    .setInputFiles({ name: 'multi.a2l', mimeType: 'text/plain', buffer: Buffer.from(doc) })
  await dialog.getByLabel('A2L-Modul').selectOption('Box')
  await dialog.getByLabel('Kommentar').fill('Getriebe')
  await button(page, 'Import übernehmen').click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Box Wert' })).toBeVisible()
})
test('search resolves a case-insensitive ID and an address outside the first page', async ({
  page,
}) => {
  await ready(page)
  const search = page.getByLabel('Parameter suchen')
  await search.fill('eGrLiMiT')
  await expect(page.getByRole('heading', { name: 'Abgasrückführung' })).toBeVisible()
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('28')
  await search.fill('0x00001000')
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('800')
  await search.fill('NoSuchParameter')
  await expect(page.getByText('Keine passenden Parameter.', { exact: false })).toBeVisible()
  await button(page, 'Alle zeigen').click()
  await expect(page.getByRole('heading', { name: 'Leerlaufdrehzahl' })).toBeVisible()
})

test('two simultaneous first opens share one initial project without a stale write', async ({
  page,
  context,
}) => {
  const gate = await context.newPage()
  await gate.route('**/lock-test', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>Storage gate</title>' }),
  )
  await gate.goto('./lock-test')
  // Let both tabs reach the storage lock before allowing the first write.
  await gate.evaluate(
    () =>
      new Promise<void>((ready) => {
        void navigator.locks.request('SolveEtCalibra-v1', () => new Promise<void>(() => ready()))
      }),
  )
  const other = await context.newPage()
  await Promise.all([page.goto('./?view=editor'), other.goto('./?view=editor')])
  await expect
    .poll(() =>
      gate.evaluate(
        async () =>
          (await navigator.locks.query()).pending?.filter(
            (lock) => lock.name === 'SolveEtCalibra-v1',
          ).length,
      ),
    )
    .toBe(2)
  await gate.close()
  for (const tab of [page, other]) {
    await expect(
      tab.getByRole('heading', { name: 'Kalibrierdaten', exact: true }).or(tab.getByRole('alert')),
    ).toHaveText('Kalibrierdaten')
    await expect(tab.getByLabel('Rohwert', { exact: true })).toHaveValue('800')
  }
})
