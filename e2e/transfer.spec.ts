import { navigate } from './navigation'
import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function source(page: Page, size: number) {
  await button(page, 'Import').click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'large.a2l',
    mimeType: 'text/plain',
    buffer: Buffer.from(`/begin PROJECT T "" /begin MODULE Load ""
 /* WorkerOnlyMarker */
 /begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT
 /begin CHARACTERISTIC T "Probe" VAL_BLK 0 L 0 NO_COMPU_METHOD 0 255 MATRIX_DIM ${size} /end CHARACTERISTIC
 /end MODULE /end PROJECT`),
  })
  await dialog.getByLabel('Kommentar').fill('Test')
  await button(page, 'Import übernehmen').click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('T[0]', { exact: true }).first()).toBeVisible()
}
type Message = { op: string; bytes: number; leak: boolean }
declare global {
  interface Window {
    wire: Message[]
  }
}
test('worker returns a small page without the journal, A2L text or all findings', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.wire = []
    window.Worker = class extends Worker {
      private ops = new Map<number, string>()
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options)
        this.addEventListener('message', ({ data }) => {
          const text = JSON.stringify(data)
          window.wire.push({
            op: this.ops.get(data.id) ?? '?',
            bytes: new TextEncoder().encode(text).length,
            leak: /WorkerOnlyMarker|"revs":|"schemas":|"log":|T\[9999\]/.test(text),
          })
        })
      }
      override postMessage(
        data: { id: number; request: { op: string } },
        options?: Transferable[] | StructuredSerializeOptions,
      ) {
        this.ops.set(data.id, data.request.op)
        if (Array.isArray(options)) super.postMessage(data, options)
        else super.postMessage(data, options)
      }
    }
  })
  await page.goto('./?view=editor')
  await source(page, 10000)
  await page.getByLabel('Rohwert', { exact: true }).fill('71')
  await page.getByLabel('Kommentar').fill('Einzelwert')
  await button(page, 'Änderung speichern').click()
  await expect(page.getByText('Einzelwert')).toBeVisible()
  await page.getByLabel('Aktive Variante').selectOption('Basis')
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('800')
  const traffic = await page.evaluate(() => window.wire)
  expect(traffic.some((r) => r.op === 'select')).toBe(true)
  expect(traffic.filter((r) => r.bytes >= 32768 || r.leak)).toEqual([])
})
test('query, sort, filter and pagination preserve the correct parameter after a write', async ({
  page,
}) => {
  await page.goto('./?view=editor')
  await source(page, 100)
  await button(page, 'Weiter').click()
  await expect(page.locator('.detail code').first()).toHaveText('T[8]')
  await page.getByLabel('Rohwert', { exact: true }).fill('23')
  await page.getByLabel('Kommentar').fill('Test Seite 2')
  await button(page, 'Änderung speichern').click()
  await expect(page.getByText('Test Seite 2')).toBeVisible()
  await expect(page.locator('.detail code').first()).toHaveText('T[8]')
  await page.getByLabel('Parameter filtern').selectOption('!')
  await expect(page.getByText('1–8 von 99')).toBeVisible()
  await button(page, 'Parameter').click()
  const search = page.getByLabel('Parameter suchen')
  for (const q of ['T[1]', 'T[4]', 'T[95]']) await search.fill(q)
  await expect(page.locator('.detail code').first()).toHaveText('T[95]')
  await search.fill('T[8]')
  await expect(page.getByText(/Keine passenden Parameter/)).toBeVisible()
  await page.getByLabel('Parameter filtern').selectOption('')
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('23')
})
test('review findings and history are accessible beyond the first page', async ({ page }) => {
  await page.goto('./?view=editor')
  await source(page, 1500)
  await navigate(page, 'Prüfung')
  await expect(page.getByText(/1500 Parameter · 1500 Befunde/)).toBeVisible()
  expect(await page.getByText('MISSING', { exact: true }).count()).toBeLessThanOrEqual(50)
  await button(page, 'Weitere Befunde').click()
  await expect(page.getByText('T[50]', { exact: true })).toBeVisible()
  await navigate(page, 'Audit-Log')
  await page.getByText('Schema angelegt · Neu', { exact: true }).click()
  await expect(page.getByText(/"software": "Load"/)).toBeVisible()
})
test('late search replies cannot replace a newer selection and waiting preserves the table layout', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.Worker = class extends Worker {
      override postMessage(
        data: { request: { op: string; search?: string } },
        options?: Transferable[] | StructuredSerializeOptions,
      ) {
        const send = () => {
          if (Array.isArray(options)) super.postMessage(data, options)
          else super.postMessage(data, options)
        }
        if (data.request.op === 'catalogue' && data.request.search === 'egrlimit') {
          window.addEventListener('release-search', send, { once: true })
          document.documentElement.dataset.held = 'yes'
        } else send()
      }
    }
  })
  await page.goto('./?view=editor')
  const search = page.getByLabel('Parameter suchen')
  await search.fill('EgrLimit')
  await expect(page.locator('html')).toHaveAttribute('data-held', 'yes')
  await expect(page.locator('.catalogue')).toHaveAttribute('aria-busy', 'true')
  expect(await page.locator('.paramrow.item').count()).toBe(8)
  await search.fill('FanStart')
  await expect(page.locator('.detail code').first()).toHaveText('FanStart')
  await page.evaluate(() => window.dispatchEvent(new Event('release-search')))
  await button(page, 'Verlauf').click()
  await expect(page.locator('.detail .history').first()).toContainText('98')
  await expect(page.locator('.detail code').first()).toHaveText('FanStart')
})
test('on-demand permissions and component selection keep the assigned keys', async ({ page }) => {
  await page.goto('./?view=editor')
  await page.getByLabel('Rolle').selectOption('admin')
  await button(page, 'Zugriffsrechte').click()
  const checkbox = (name: string) => page.getByRole('checkbox', { name, exact: true })
  await expect(checkbox('BoostTarget')).toBeChecked()
  await expect(checkbox('Motor')).toBeChecked()
  await page.getByLabel('Parameter filtern').fill('FanStart')
  await checkbox('FanStart').check()
  await page.getByLabel('Kommentar', { exact: true }).last().fill('Lüfter')
  await button(page, 'Rechte speichern').click()
  await expect(page.getByRole('status')).toBeVisible()
  await expect(checkbox('FanStart')).toBeChecked()
  await expect(checkbox('BoostTarget')).toBeChecked()
  await navigate(page, 'Komponenten')
  await page.getByLabel('Komponentenname').fill('Luefter')
  await checkbox('FanStart').check()
  await page.getByLabel('Kommentar').fill('Lüfterbaustein')
  await button(page, 'Version speichern').click()
  await expect(page.getByRole('heading', { name: 'Luefter · v1' })).toBeVisible()
  await page.getByLabel('Rolle').selectOption('engineer')
  await navigate(page, 'Kalibrierdaten')
  await page.getByLabel('Parameter suchen').fill('FanStart')
  await expect(page.locator('.detail code').first()).toHaveText('FanStart')
  await expect(page.getByLabel('Rohwert', { exact: true })).toBeEnabled()
})
test('audit print loads evidence for the entire filtered selection then restores the list', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.print = () => {
      const evidence = [...document.querySelectorAll('.audit details[open] pre')]
      document.documentElement.dataset.printed = String(
        evidence.filter((e) => e.textContent?.includes('"software"')).length,
      )
    }
  })
  await page.goto('./?view=editor')
  await navigate(page, 'Audit-Log')
  await page.getByLabel('Historie durchsuchen').fill('Schema angelegt')
  await expect(page.locator('.audit details')).toHaveCount(2)
  await button(page, 'Druck / PDF').click()
  await expect(page.locator('html')).toHaveAttribute('data-printed', '2')
  await expect(page.locator('.audit details[open]')).toHaveCount(0)
  await expect(page.locator('.audit details')).toHaveCount(2)
})
test('table conversion preview distinguishes zero from an undefined mapping', async ({ page }) => {
  await page.goto('./?view=editor')
  await button(page, 'Import').click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'mapping.a2l',
    mimeType: 'text/plain',
    buffer: Buffer.from(
      '/begin PROJECT P "" /begin MODULE Test "" /begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT ' +
        '/begin CHARACTERISTIC T "Probe" VALUE 0 L 0 Scale 0 255 /end CHARACTERISTIC ' +
        '/begin COMPU_METHOD Scale "x" TAB_NOINTP "%6.1" "bar" COMPU_TAB_REF K /end COMPU_METHOD ' +
        '/begin COMPU_TAB K "table" TAB_NOINTP 2 0 0 10 5 /end COMPU_TAB /end MODULE /end PROJECT',
    ),
  })
  await dialog.getByLabel('Kommentar').fill('Kennlinie')
  await button(page, 'Import übernehmen').click()
  await expect(dialog).toHaveCount(0)
  const input = page.getByLabel('Rohwert', { exact: true })
  await input.fill('7')
  await expect(page.locator('small').filter({ hasText: /Keine Umrechnung/ })).toBeVisible()
  await page.getByLabel('Kommentar').fill('Zuordnung')
  await expect(button(page, 'Änderung speichern')).toBeDisabled()
  await input.fill('0')
  await expect(page.locator('small').filter({ hasText: /Vorschau · 0 bar/ })).toBeVisible()
  await button(page, 'Änderung speichern').click()
  await expect(page.getByText('Zuordnung')).toBeVisible()
})
