import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
const value = (page: Page) => field(page, 'Rohwert')
async function edit(page: Page, raw: string) {
  await value(page).fill(raw)
  await page.getByRole('textbox', { name: 'Kommentar', exact: true }).fill('Versuch ' + raw)
  await button(page, 'Änderung speichern').click()
}
async function copy(page: Page, label: string) {
  await button(page, /^Projekte\b/).click()
  await button(page, 'Kopie anlegen').click()
  await field(page, 'Lokaler Projektname').fill(label)
  await button(page, 'Kopie speichern').click()
}
async function backup(page: Page, format: 'JSON' | 'SQLite') {
  await button(page, /^Projekte\b/).click()
  await button(page, 'Sicherung erstellen').click()
  const wait = page.waitForEvent('download')
  await button(page, 'Projekt als ' + format).click()
  const download = await wait
  const buffer = await readFile(await download.path())
  await page.keyboard.press('Escape')
  return { name: download.suggestedFilename(), buffer, mimeType: 'application/octet-stream' }
}
async function legacy(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, fail) => {
      const r = indexedDB.open('SolveEtCalibra-v1', 1)
      r.onsuccess = () => ok(r.result)
      r.onerror = () => fail(r.error)
    })
    function get(key: string) {
      return new Promise<unknown>((ok, fail) => {
        const r = db.transaction('state').objectStore('state').get(key)
        r.onsuccess = () => ok(r.result)
        r.onerror = () => fail(r.error)
      })
    }
    const mode = await get('mode')
    const bytes =
      mode === 'OPFS'
        ? new Uint8Array(
            await (
              await (
                await (
                  await navigator.storage.getDirectory()
                ).getFileHandle('solve-et-calibra-v1.sqlite')
              ).getFile()
            ).arrayBuffer(),
          )
        : ((await get('project')) as Uint8Array)
    db.close()
    return {
      mode,
      hash: Array.from(
        new Uint8Array(await crypto.subtle.digest('SHA-256', Uint8Array.from(bytes))),
      ),
    }
  })
}
test('same branches in parallel tabs stay independent, reject stale writes and reopen offline', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor')
  await expect(value(page)).toHaveValue('800')
  const before = await legacy(page)
  expect(before.mode).toBe('OPFS')
  await field(page, 'Kommentar').fill('Entwurf im Hauptprojekt')
  await copy(page, 'Nord')
  const open = page.waitForEvent('popup')
  await page.getByRole('link', { name: 'In neuem Tab öffnen' }).click()
  const other = await open
  await page.keyboard.press('Escape')
  await expect(page.getByRole('textbox', { name: 'Kommentar', exact: true })).toHaveValue(
    'Entwurf im Hauptprojekt',
  )
  await expect(button(other, /^Projekte\b/)).toContainText('Nord')
  await expect(field(other, 'Kommentar')).toHaveValue('')
  await expect(field(other, 'Aktive Variante')).toHaveValue('Basis')
  const parallel = await context.newPage()
  await parallel.goto(other.url())
  await expect(value(parallel)).toHaveValue('800')
  await edit(other, '824')
  await expect(other.getByText('Versuch 824')).toBeVisible()
  expect(await legacy(page)).toEqual(before)
  await edit(parallel, '825')
  await expect(parallel.getByRole('alert')).toContainText('STALE')
  await edit(page, '819')
  await expect(page.getByText('Versuch 819')).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await parallel.reload()
  await expect(value(parallel)).toHaveValue('824')
  await button(parallel, /^Projekte\b/).click()
  await button(parallel, 'Stammprojekt öffnen').click()
  await button(parallel, 'Hier wechseln').click()
  await expect(value(parallel)).toHaveValue('819')
  await expect(button(parallel, /^Projekte\b/)).toContainText('Orion GT')
  await expect(value(other)).toHaveValue('824')
})
for (const format of ['SQLite', 'JSON'] as const) {
  test(
    format +
      ' backup restores in a new project by default, cancel and switch leave original intact',
    async ({ page }) => {
      await page.goto('./?view=editor')
      const file = await backup(page, format)
      await edit(page, '829')
      // Wait for the persisted journal entry, not the text in the open draft.
      await expect(page.getByRole('paragraph').filter({ hasText: 'Versuch 829' })).toBeVisible()
      await expect(field(page, 'Kommentar')).toHaveValue('')
      const before = await legacy(page)
      await button(page, 'Import').click()
      await page.locator('input[type=file]').setInputFiles(file)
      await field(page, 'Lokaler Projektname').fill('Rückspiel')
      await page.keyboard.press('Escape')
      await button(page, /^Projekte\b/).click()
      await expect(page.getByText('Rückspiel', { exact: true })).toHaveCount(0)
      await button(page, 'Projekt importieren').click()
      await page.locator('input[type=file]').setInputFiles(file)
      await field(page, 'Lokaler Projektname').fill('Rückspiel')
      await button(page, 'Import übernehmen').click()
      await button(page, 'Hier wechseln').click()
      await expect(button(page, /^Projekte\b/)).toContainText('Rückspiel')
      await expect(value(page)).toHaveValue('800')
      expect((await backup(page, format)).buffer.equals(file.buffer)).toBe(true)
      expect(await legacy(page)).toEqual(before)
      await page.setViewportSize({ width: 390, height: 844 })
      await button(page, /^Projekte\b/).click()
      await button(page, 'Stammprojekt öffnen').click()
      await page.keyboard.press('Escape')
      await expect(value(page)).toHaveValue('800')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    },
  )
}
test('unknown project address never creates the default workspace or silently falls back', async ({
  page,
}) => {
  await page.goto('./#project=4fbaf63e-a631-43fb-b41e-d1096185d97f')
  await expect(page.getByRole('alert')).toContainText('PROJECT_MISSING')
  await expect(value(page)).toHaveCount(0)
  expect(
    await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory()
      try {
        await root.getFileHandle('solve-et-calibra-v1.sqlite')
        return true
      } catch (e) {
        if (e instanceof DOMException && e.name === 'NotFoundError') return false
        throw e
      }
    }),
  ).toBe(false)
  await button(page, 'Stammprojekt öffnen').click()
  await expect(value(page)).toHaveValue('800')
})
test('administrator creates a separate A2L project on an IndexedDB profile without replacing v1', async ({
  page,
  context,
}) => {
  await context.route('**/engine.worker-*.js', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        'Object.defineProperty(navigator.storage, "getDirectory", {value:undefined});\n' +
        (await response.text()),
    })
  })
  await page.goto('./?view=editor')
  await expect(value(page)).toHaveValue('800')
  const before = await legacy(page)
  expect(before.mode).toBe('IndexedDB')
  await field(page, 'Rolle').selectOption('admin')
  await button(page, 'Import').click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'plant.a2l',
    mimeType: 'text/plain',
    buffer: Buffer.from(`/begin PROJECT T "" /begin MODULE VCU ""
 /begin RECORD_LAYOUT L FNC_VALUES 1 UWORD ROW_DIR DIRECT /end RECORD_LAYOUT
 /begin CHARACTERISTIC Point "Prüfpunkt" VALUE 128 L 0 NO_COMPU_METHOD 0 3000 /end CHARACTERISTIC
 /end MODULE /end PROJECT`),
  })
  await dialog.getByRole('combobox', { name: 'Schema verwenden' }).selectOption('new')
  await field(page, 'Lokaler Projektname').fill('Werkbank')
  await dialog.getByLabel('Kommentar').fill('Aufbau')
  await button(page, 'Import übernehmen').click()
  await button(page, 'Hier wechseln').click()
  await expect(button(page, /^Projekte\b/)).toContainText('Werkbank')
  await expect(page.getByRole('heading', { name: 'Prüfpunkt' })).toBeVisible()
  await expect(field(page, 'Rolle')).toHaveValue('pilot')
  expect(await legacy(page)).toEqual(before)
})

test('quota and aborted transaction between directory and data leave no phantom projects', async ({
  page,
  context,
}) => {
  await context.route('**/engine.worker-*.js', async (route) => {
    const response = await route.fetch()
    const faults = `
      const addRecord = IDBObjectStore.prototype.add;
      let attempts=0;
      IDBObjectStore.prototype.add = function(data,key) {
        if(!String(key).startsWith('project:')) return addRecord.call(this,data,key)
        if(++attempts === 1) throw new DOMException('quota','QuotaExceededError')
        const result=addRecord.call(this,data,key)
        if(attempts===2) this.transaction.abort()
        return result
      };
    `
    await route.fulfill({ response, body: faults + (await response.text()) })
  })
  await page.goto('./?view=editor')
  await expect(value(page)).toHaveValue('800')
  const before = await legacy(page)
  await copy(page, 'Süd')
  for (const failure of ['QUOTA', 'ABORT']) {
    await expect(page.getByRole('alert')).toContainText(failure)
    const keys = await page.evaluate(
      async () =>
        new Promise<IDBValidKey[]>((ok, fail) => {
          const r = indexedDB.open('SolveEtCalibra-v1', 1)
          r.onsuccess = () => {
            const db = r.result
            const names = db.transaction('state').objectStore('state').getAllKeys()
            names.onsuccess = () => {
              db.close()
              ok(names.result)
            }
            names.onerror = () => fail(names.error)
          }
          r.onerror = () => fail(r.error)
        }),
    )
    expect(keys.filter((k) => String(k).includes(':'))).toEqual([])
    await button(page, 'Kopie speichern').click()
  }
  await expect(button(page, 'Hier wechseln')).toBeVisible()
  expect(await legacy(page)).toEqual(before)
  await button(page, 'Im aktuellen Projekt bleiben').click()
  await button(page, /^Projekte\b/).click()
  await expect(button(page, 'Süd öffnen')).toHaveCount(1)
})

test('100 alternating cold worker sessions bind the correct project, branch and raw value offline', async ({
  page,
  context,
}) => {
  test.setTimeout(240000)
  await page.goto('./?view=editor')
  await copy(page, 'Vergleich')
  const link = await page.getByRole('link', { name: 'In neuem Tab öffnen' }).getAttribute('href')
  const id = new URLSearchParams(new URL(link!, page.url()).hash.slice(1)).get('project')!
  expect(id).toBeTruthy()
  await button(page, 'Im aktuellen Projekt bleiben').click()
  await edit(page, '826')
  await expect(page.getByText('Versuch 826')).toBeVisible()
  const url = page
    .workers()
    .find((worker) => worker.url().includes('engine.worker-'))!
    .url()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  const runs = await page.evaluate(
    async ({ url, id }) => {
      const results: [string, string, number][] = []
      for (let i = 0; i < 100; i++) {
        const worker = new Worker(url, { type: 'module' })
        try {
          const view = await new Promise<{
            project: { id: string }
            v: string
            first: { detail: { raw: number } }
          }>((ok, fail) => {
            worker.onerror = (event) => fail(Error(event.message))
            worker.onmessage = ({ data }) =>
              data.error ? fail(Error(data.error)) : ok(data.result)
            worker.postMessage({
              id: 1,
              request: { op: 'open', projectId: i % 2 ? 'default' : id },
            })
          })
          results.push([view.project.id, view.v, view.first.detail.raw])
        } finally {
          worker.terminate()
        }
      }
      return results
    },
    { url, id },
  )
  expect(runs).toEqual(
    Array.from({ length: 100 }, (_, i) => (i % 2 ? ['default', 'Basis', 826] : [id, 'Basis', 800])),
  )
})

test('a missing registered v1 image blocks seeding and still permits explicit access to surviving copies', async ({
  page,
}) => {
  await page.goto('./?view=editor')
  await edit(page, '853')
  await expect(page.getByText('Versuch 853')).toBeVisible()
  await copy(page, 'Reserve')
  await button(page, 'Im aktuellen Projekt bleiben').click()
  expect((await legacy(page)).mode).toBe('OPFS')
  await page.evaluate(async () =>
    (await navigator.storage.getDirectory()).removeEntry('solve-et-calibra-v1.sqlite'),
  )
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('PROJECT_MISSING')
  await expect(value(page)).toHaveCount(0)
  await button(page, 'Reserve öffnen').click()
  await expect(button(page, /^Projekte\b/)).toContainText('Reserve')
  await expect(value(page)).toHaveValue('853')
})

test('recovery can start from an external backup alone without overwriting a damaged primary image', async ({
  page,
}) => {
  await page.goto('./?view=editor')
  const saved = await backup(page, 'JSON')
  const damaged = await page.evaluate(async () => {
    const file = await (
      await navigator.storage.getDirectory()
    ).getFileHandle('solve-et-calibra-v1.sqlite')
    const stream = await file.createWritable()
    await stream.write('damaged v1')
    await stream.close()
    return (await file.getFile()).text()
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('FORMAT')
  await button(page, 'Aus Sicherung wiederherstellen').click({ timeout: 5000 })
  const input = page.locator('input[type=file]')
  await input.setInputFiles({
    ...saved,
    buffer: Buffer.from(saved.buffer.toString().replace('"head":"', '"head":"x')),
  })
  await field(page, 'Lokaler Projektname').fill('Neustart')
  await button(page, 'Prüfen und als neues Projekt öffnen').click()
  await expect(page.getByText(/\(HASH\)/)).toBeVisible()
  await input.setInputFiles(saved)
  await button(page, 'Prüfen und als neues Projekt öffnen').click()
  await expect(button(page, /^Projekte\b/)).toContainText('Neustart')
  expect((await backup(page, 'JSON')).buffer.equals(saved.buffer)).toBe(true)
  expect(
    await page.evaluate(async () => {
      const file = await (
        await navigator.storage.getDirectory()
      ).getFileHandle('solve-et-calibra-v1.sqlite')
      return (await file.getFile()).text()
    }),
  ).toBe(damaged)
})

test('unavailable primary offers an explicit separate example without reseeding the missing file', async ({
  page,
}) => {
  await page.goto('./?view=editor')
  await expect(value(page)).toHaveValue('800')
  await page.evaluate(async () =>
    (await navigator.storage.getDirectory()).removeEntry('solve-et-calibra-v1.sqlite'),
  )
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('PROJECT_MISSING')
  await expect(
    page.getByRole('link', { name: 'Winterversuch ohne Projektspeicher öffnen' }),
  ).toHaveAttribute('href', './?demo=winter')
  await button(page, 'Separates Beispiel anlegen').click()
  await field(page, 'Lokaler Projektname').fill('Neuer Versuch')
  await button(page, 'Beispiel speichern und öffnen').click()
  await expect(button(page, /^Projekte\b/)).toContainText('Neuer Versuch')
  await expect(value(page)).toHaveValue('800')
  await button(page, /^Projekte\b/).click()
  await expect(button(page, 'Kopie anlegen')).toBeVisible()
  const original = await page.context().newPage()
  await original.goto('./?view=editor')
  await expect(original.getByRole('alert')).toContainText('PROJECT_MISSING')
  await button(original, 'Neuer Versuch öffnen').click()
  await expect(value(original)).toHaveValue('800')
})
