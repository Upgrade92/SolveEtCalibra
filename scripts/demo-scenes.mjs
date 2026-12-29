import { expect as playwrightExpect } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const expect = playwrightExpect.configure({ timeout: 15000 })
const button = (page, name) => page.getByRole('button', { name, exact: true })
const field = (page, name) => page.getByLabel(name, { exact: true })
const raw = (page) => field(page, 'Rohwert')
const note = (page) => field(page, 'Kommentar').last()
const role = (page) => field(page, 'Rolle')
async function download(page, target) {
  const wait = page.waitForEvent('download')
  await target.click()
  const file = await wait
  return {
    name: file.suggestedFilename(),
    buffer: await readFile(await file.path()),
    mimeType: 'application/json',
  }
}

async function winter(page, take) {
  const open = button(page, 'Nachweis ansehen')
  await expect(open).toBeDisabled()
  await take(page.getByText('Fehlt · THM_01'))
  const check = field(page, 'Thermik')
  await take(check, () => check.check())
  await expect(open).toBeEnabled()
  await take(open, async () => {
    await open.click()
    await expect(page.getByText('2 von 5 xCUs geändert')).toBeVisible()
  })
  const engine = button(page, 'Details zu ECM_01')
  await take(engine, async () => {
    await engine.click()
    for (const text of ['28 %', '26 %', 'SIM-001', 'SIM-002'])
      await expect(page.getByText(text, { exact: true }).filter({ visible: true })).toBeVisible()
  })
  const metadata = page.locator('.diff-row').filter({ hasText: 'EgrLimit' }).locator('summary')
  await take(metadata, async () => {
    await metadata.click()
    await page.locator('.diff-row').filter({ hasText: 'EgrLimit' }).scrollIntoViewIfNeeded()
  })
  // Collapse the first expanded unit before moving to the second one.
  await engine.click()
  const transmission = button(page, 'Details zu TCM_01')
  const shift = page.locator('.diff-row').filter({ hasText: 'ShiftUp' })
  await take(transmission, async () => {
    await transmission.click()
    await expect(shift).toContainText('3200 rpm')
    await expect(shift).toContainText('3300 rpm')
  })
  await take(shift)
  const save = button(page, 'Manifest speichern')
  let file
  await take(save, async () => {
    file = await download(page, save)
    const hash = createHash('sha256').update(file.buffer).digest('hex')
    await expect(page.getByText(hash, { exact: true })).toBeVisible()
  })
  const result = page.getByText('Manifest stimmt überein')
  await take(page.locator('.vh-upload'), async () => {
    await field(page, 'Manifest prüfen').setInputFiles(file)
    await expect(result).toBeVisible()
  })
  await take(page.locator('.vh-status.ok').filter({ has: result }))
}

async function merge(page, take) {
  const click = (name) => take(button(page, name), () => button(page, name).click())
  await expect(role(page)).toHaveValue('pilot')
  const idle = page.locator('.diff-row').filter({ hasText: 'IdleSpeed' })
  await button(page, 'Varianten').click()
  await take(button(page, 'Vergleich'), async () => {
    await button(page, 'Vergleich').click()
    await expect(field(page, 'Variante A')).toHaveValue('Basis')
    await expect(field(page, 'Variante B')).toHaveValue('Winter')
    await expect(idle).toContainText('+100 rpm')
  })
  await take(idle)
  await button(page, 'Kalibrieren').click()
  await click('Kalibrierdaten')
  await expect(raw(page)).toHaveValue('800')
  await take(raw(page), () => raw(page).fill('820'))
  const reason = 'Warmlauf bei Kälte stabilisieren'
  await take(note(page), () => note(page).fill(reason))
  await take(button(page, 'Änderung speichern'), async () => {
    await button(page, 'Änderung speichern').click()
    await expect(page.getByText(reason).first()).toBeVisible()
  })
  await button(page, 'Varianten').click()
  await click('Verzweigen & zusammenführen')
  await expect(page.getByRole('combobox', { name: 'Quellvariante' })).toHaveValue('Winter')
  const choice = page.getByLabel(/IdleSpeed · Basis 780/)
  await take(button(page, 'Vergleichen'), async () => {
    await button(page, 'Vergleichen').click()
    await expect(page.getByText(/1 Konflikt ·/)).toBeVisible()
    await expect(choice).toContainText('Basis · 820')
    await expect(choice).toContainText('Winter · 900')
    await expect(button(page, 'Zusammenführen')).toBeDisabled()
  })
  await take(choice, () => choice.selectOption('B'))
  await take(note(page), () => note(page).fill('Kaltstart hat Vorrang im Winterversuch'))
  await take(button(page, 'Zusammenführen'), async () => {
    await button(page, 'Zusammenführen').click()
    await expect(choice).toHaveCount(0)
  })
  await button(page, 'Kalibrieren').click()
  await click('Kalibrierdaten')
  await expect(field(page, 'Aktive Variante')).toHaveValue('Basis')
  await expect(raw(page)).toHaveValue('900')
  await take(raw(page))
}

async function sums(page, take) {
  const select = (user) => take(role(page), () => role(page).selectOption(user))
  const review = button(page, 'Review bestätigen')
  const release = button(page, 'Stand freigeben')
  await select('engineer')
  await button(page, 'Prüfen & Freigeben').click()
  await take(button(page, 'Prüfung'), async () => {
    await button(page, 'Prüfung').click()
    await expect(page.locator('.history').first()).toContainText('EgrLimit')
  })
  await expect(review).toBeDisabled()
  await expect(release).toBeDisabled()
  await take(page.getByText('Review durch Type Approval Authority erforderlich'))
  const approved = 'EgrLimit im Beispiel geprüft'
  const released = 'Basis nach Prüfung von EgrLimit freigegeben'
  await select('authority')
  await take(note(page), () => note(page).fill(approved))
  await take(review, async () => {
    await review.click()
    await expect(page.getByText('Review bestätigt', { exact: true })).toBeVisible()
  })
  await select('pilot')
  await take(note(page), () => note(page).fill(released))
  await take(release, async () => {
    await release.click()
    await expect(page.getByText('Stand freigegeben')).toBeVisible()
  })
  const entry = page.locator('.audit details').filter({ hasText: released })
  await take(button(page, 'Audit-Log'), async () => {
    await button(page, 'Audit-Log').click()
    await expect(page.getByRole('heading', { name: /SUMS-Audit/ })).toBeVisible()
    await expect(page.locator('.audit details').filter({ hasText: approved })).toContainText(
      'Type Approval Authority',
    )
    await expect(entry).toContainText('Calibration Pilot')
  })
  await take(entry.locator('summary'), async () => {
    await entry.locator('summary').click()
    await expect(entry.locator('pre')).not.toBeEmpty()
  })
  await take(entry.locator('.evidence'))
}

async function recovery(page, take) {
  const click = (name) => take(button(page, name), () => button(page, name).click())
  await expect(raw(page)).toHaveValue('800')
  await click(/^Projekte\b/)
  await click('Kopie anlegen')
  const label = field(page, 'Lokaler Projektname')
  await take(label, () => label.fill('Winter Nord'))
  await click('Kopie speichern')
  const link = page.getByRole('link', { name: 'In neuem Tab öffnen' })
  let copy
  await take(link, async () => {
    const popup = page.waitForEvent('popup')
    await link.click()
    copy = await popup
    await expect(button(copy, /^Projekte\b/)).toContainText('Winter Nord')
    await expect(raw(copy)).toHaveValue('800')
    await page.keyboard.press('Escape')
    return copy
  })
  async function edit(tab, value, reason) {
    await tab.bringToFront()
    await raw(tab).fill(value)
    await note(tab).fill(reason)
    await take(button(tab, 'Änderung speichern'), async () => {
      await button(tab, 'Änderung speichern').click()
      await expect(tab.getByText(reason).first()).toBeVisible()
    })
  }
  await edit(copy, '824', 'Winter Nord bei Frost')
  await expect(raw(page)).toHaveValue('800')
  await edit(page, '819', 'Warmlauf im Stammprojekt')
  await click(/^Projekte\b/)
  await click('Sicherung erstellen')
  const save = button(page, 'Projekt als JSON')
  let file
  await take(save, async () => {
    file = await download(page, save)
  })
  await page.keyboard.press('Escape')

  // Only the fresh, temporary Playwright context on the private preview server is affected.
  await page.evaluate(async () => {
    const file = await (
      await navigator.storage.getDirectory()
    ).getFileHandle('solve-et-calibra-v1.sqlite')
    const stream = await file.createWritable()
    await stream.write('Testschaden')
    await stream.close()
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('FORMAT')
  await take(page.getByRole('alert'))
  await click('Aus Sicherung wiederherstellen')
  const input = page.locator('input[type=file]')
  await take(input, async () => {
    await input.setInputFiles(file)
    await label.fill('Rückspiel')
  })
  const open = button(page, 'Prüfen und als neues Projekt öffnen')
  await take(open, async () => {
    await open.click()
    await expect(button(page, /^Projekte\b/)).toContainText('Rückspiel')
    await expect(raw(page)).toHaveValue('819')
  })
  await expect(raw(copy)).toHaveValue('824')
  await take(raw(page))
  await button(page, /^Projekte\b/).click()
  await button(page, 'Sicherung erstellen').click()
  expect((await download(page, save)).buffer.equals(file.buffer)).toBe(true)
  expect(
    await page.evaluate(async () => {
      const file = await (
        await navigator.storage.getDirectory()
      ).getFileHandle('solve-et-calibra-v1.sqlite')
      return (await file.getFile()).text()
    }),
  ).toBe('Testschaden')
}

export const scenes = { '01': winter, '02': merge, '03': sums, '04': recovery }
