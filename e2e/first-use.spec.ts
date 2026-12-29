import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import axe from 'axe-core'
import { text } from '../src/first-use/copy'
import { bookSchema, emptyBook, report } from '../src/first-use/study'

const observe = './?first-use=observe&lang=en'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const pick = (p: Page, name: string, value: string) =>
  p.getByRole('combobox', { name }).selectOption(value)
const step = (p: Page) => p.getByRole('heading', { level: 2 }).first()
const alert = (p: Page) => p.getByRole('alert')
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  const file = await event
  expect(file.suggestedFilename()).toMatch(/^SolveEtCalibra-first-use-/)
  return JSON.parse(await readFile(await file.path(), 'utf8'))
}
async function load(page: Page, doc: unknown) {
  const event = page.waitForEvent('filechooser')
  await button(page, 'Load record').click()
  const chooser = await event
  await chooser.setFiles({
    name: 'private.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(doc)),
  })
}
async function start(page: Page) {
  await pick(page, 'Participant browser', 'Firefox')
  await pick(page, 'Input method', 'keyboard')
  await button(page, 'Start timer').press('Enter')
  await expect(step(page)).toBeFocused()
  await expect(page.getByRole('timer')).toBeVisible()
}
async function score(page: Page, decision = 'historical') {
  await pick(page, 'Which vehicles', 'BC')
  await pick(page, 'Complete trace', 'C')
  await pick(page, 'Decision on withdrawal', decision)
  await page.getByLabel('Route and wrong turns').fill('anonymous-test-route')
  await page.getByLabel('Finding, evidence').fill('Test only · IMP-291 and DEC-291')
}
async function audit(page: Page) {
  await page.evaluate(axe.source)
  const problems = await page.evaluate(async () => {
    await document.fonts.ready
    const result = await (window as Window & { axe?: typeof axe }).axe!.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
  })
  expect(problems).toEqual([])
}
test('UX.06 · the printable brief is neutral and links to a fresh workspace without a guided answer', async ({
  page,
  context,
}) => {
  const requests: string[] = []
  context.on('request', (req) => {
    if (req.url().includes('.webm')) requests.push(req.url())
  })
  await page.goto('./?first-use=task&lang=de')
  await expect(page.getByText(text.de.prompt)).toBeVisible()
  await expect(page.getByRole('main')).not.toContainText(
    /DEC-291|ECM_01|IMP-291|Winter_02|Fahrzeug B|Moderation/,
  )
  await expect(page.getByRole('link', { name: /Arbeitsplatz öffnen/ })).toHaveAttribute(
    'href',
    './?lang=de',
  )
  await button(page, 'EN').click()
  await expect(page.getByText(text.en.prompt)).toBeVisible()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText(text.en.prompt)).toBeVisible()
  await audit(page)
  await page.emulateMedia({ media: 'print' })
  await expect(button(page, 'Print assignment')).toBeHidden()
  await expect(page.getByText(text.en.prompt)).toBeVisible()
  await page.emulateMedia({ media: 'screen' })
  expect(requests).toEqual([])
  expect(page.workers()).toHaveLength(0)
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  const opening = page.waitForEvent('popup')
  await page.getByRole('link', { name: /Open workspace/ }).click()
  const workspace = await opening
  await expect(workspace).toHaveURL(/\/\?lang=en$/)
  await expect(workspace.getByRole('region', { name: 'Orion GT' })).toBeVisible()
})
test('UX.06 · time markers survive DE/EN and private observations can resume from a separate file offline', async ({
  page,
  context,
}) => {
  test.setTimeout(60000)
  await page.goto(observe)
  await expect(page.getByText(text.en.practice, { exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await pick(page, 'Assignment language', 'de')
  await expect(page.getByRole('link', { name: /Participant brief/ })).toHaveAttribute(
    'href',
    './?first-use=task&lang=de',
  )
  await start(page)
  await button(page, 'Wrong turn').click()
  await button(page, 'In-product help').click()
  await button(page, 'DE').click()
  await button(page, 'Erster Beleg').press('Enter')
  await expect(button(page, 'Erster Beleg')).toBeDisabled()
  await button(page, 'Antwort erhalten').click()
  await expect(step(page)).toBeFocused()
  await expect(page.getByRole('timer')).toHaveCount(0)
  await button(page, 'EN').click()
  await score(page)
  await page.getByLabel('Help used').fill('Chapter found without prompting')
  await button(page, 'DE').click()
  await expect(page.getByLabel('Gewählter Weg')).toHaveValue('anonymous-test-route')
  await button(page, 'EN').click()
  await button(page, 'Complete session').click()
  await expect(step(page)).toContainText('P2')
  await expect(page.getByRole('combobox', { name: 'Observation mode' })).toBeDisabled()
  const summary = await download(page, 'Save summary')
  expect(summary).toMatchObject({
    status: 'practice',
    count: 1,
    independent: 1,
    product: 1,
    detours: 1,
  })
  expect(JSON.stringify(summary)).not.toContain('anonymous-test-route')
  const book = bookSchema.parse(await download(page, 'Save record'))
  expect(book.sessions[0]).toMatchObject({
    language: 'de',
    input: 'keyboard',
    confirmed: false,
    path: 'anonymous-test-route',
  })
  expect(book.sessions[0]!.events.map((e) => e.kind)).toEqual(['detour', 'product', 'evidence'])
  expect(summary).toEqual(report(book))
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain(
    'anonymous-test-route',
  )
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  await page.reload()
  await expect(step(page)).toContainText('P1')
  for (const invalid of [
    summary,
    { ...book, status: 'reached' },
    { ...book, sessions: [...book.sessions, ...book.sessions] },
    { ...book, revision: '0'.repeat(40) },
    { private: 'a'.repeat(262145) },
  ]) {
    await load(page, invalid)
    await expect(alert(page)).toContainText('Unable to load')
    await expect(step(page)).toContainText('P1')
  }
  await load(page, book)
  await expect(step(page)).toContainText('P2')
  await expect(alert(page)).toHaveCount(0)
  await expect(button(page, 'Load record')).toHaveCount(0)
  await start(page)
  await button(page, 'Moderator hint').click()
  await button(page, 'First evidence').click()
  await button(page, 'Answer received').click()
  await score(page)
  await page.getByLabel('Help used').fill('Moderator showed the route')
  await button(page, 'Complete session').click()
  await expect(step(page)).toContainText('P3')
  expect(await download(page, 'Save summary')).toMatchObject({
    count: 2,
    independent: 1,
    moderated: 1,
  })
  await download(page, 'Save record')
})
test('UX.06 · 320px, abort, incorrect clearance and a version-bound field session', async ({
  page,
}) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto(observe)
  await expect(step(page)).toContainText('P1')
  await audit(page)
  const rev = await page.locator('code').innerText()
  const option = page.getByRole('option', { name: 'Field observation' })
  if (rev === 'local') {
    await expect(option).toBeDisabled()
  } else {
    await pick(page, 'Observation mode', 'field')
    await expect(page.getByRole('checkbox')).not.toBeChecked()
    await page.getByRole('checkbox').check()
  }
  await start(page)
  await button(page, 'Record withdrawal').click()
  await score(page, 'releaseC')
  await expect(alert(page)).toContainText('incorrect clearance')
  await expect(page.getByLabel('Reason for withdrawal')).toHaveAttribute('required', '')
  await page.getByLabel('Reason for withdrawal').fill('Synthetic counterexample')
  await audit(page)
  await button(page, 'Complete session').click()
  await expect(step(page)).toContainText('P2')
  const summary = await download(page, 'Save summary')
  expect(summary).toMatchObject({
    count: 1,
    aborted: 1,
    independent: 0,
    falseReleases: 1,
    status: rev === 'local' ? 'practice' : 'stopped',
  })
  await page.locator('summary').click()
  await expect(page.getByText('Synthetic counterexample')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const doc = await download(page, 'Save record')
  expect(doc.sessions[0].revision).toBe(rev)
  await page.reload()
  await load(page, {
    ...doc,
    revision: 'e'.repeat(40),
    sessions: [{ ...doc.sessions[0], revision: 'e'.repeat(40) }],
  })
  await expect(alert(page)).toContainText('Unable to load')
})
test('UX.06 · a synthetic fifth observation closes the round without upgrading a rehearsal', async ({
  page,
}) => {
  test.setTimeout(60000)
  await page.goto(observe)
  const revision = await page.locator('code').innerText()
  const field = revision !== 'local'
  const book = emptyBook(revision)
  if (field) book.mode = 'field'
  for (let n = 1; n <= 4; n++)
    book.sessions.push({
      id: 'P' + n,
      revision,
      confirmed: field,
      language: 'en',
      input: 'keyboard',
      browser: 'Firefox',
      events: [{ kind: 'evidence', ms: 100 }],
      elapsed: 200,
      scope: 'BC',
      reverse: 'B',
      decision: 'historical',
      outcome: 'answer',
      path: 'Synthetic route',
      finding: 'Synthetic evidence',
      help: '',
      reason: '',
    })
  await load(page, book)
  await expect(step(page)).toContainText('P5')
  if (field) {
    await expect(page.getByText(text.en.open, { exact: true })).toBeVisible()
    await page.getByRole('checkbox').check()
  }
  await start(page)
  await button(page, 'Moderator hint').click()
  await button(page, 'First evidence').click()
  await button(page, 'Answer received').click()
  await score(page)
  await page.getByLabel('Help used').fill('Synthetic prompt')
  await button(page, 'Complete session').click()
  await expect(step(page)).toHaveText(text.en.done)
  await expect(step(page)).toBeFocused()
  await expect(button(page, 'Start timer')).toHaveCount(0)
  await expect(page.locator('summary')).toHaveCount(5)
  await expect(
    page.getByText(field ? text.en.reached : text.en.practice, { exact: true }),
  ).toBeVisible()
  expect(await download(page, 'Save summary')).toMatchObject({
    count: 5,
    independent: 4,
    moderated: 1,
    status: field ? 'reached' : 'practice',
  })
  await download(page, 'Save record')
})
test('UX.06 · mixed and unknown contexts cannot expose answers or open a project', async ({
  page,
}) => {
  for (const suffix of [
    'task&guide=CR-291',
    'observe&lang=xx',
    'task&lang=xx&lang=de',
    'observe&learn=01',
    'other',
    'task#project=default',
    'task&first-use=observe',
  ]) {
    await page.goto('./?first-use=' + suffix)
    await expect(alert(page)).toBeVisible()
    await button(page, 'EN').click()
    await expect(alert(page)).toHaveText(text.en.invalid)
    await expect(page.locator('form,textarea,video')).toHaveCount(0)
    expect(page.workers()).toHaveLength(0)
  }
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
})
