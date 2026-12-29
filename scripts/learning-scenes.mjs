import { expect as playwrightExpect } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const expect = playwrightExpect.configure({ timeout: 15000 })
const button = (page, name) => page.getByRole('button', { name, exact: true })
const field = (page, name) => page.getByLabel(name, { exact: true })
const raw = (page) => page.getByRole('spinbutton', { name: 'Raw value' })
const note = (page) => field(page, 'Comment').last()
const role = (page) => field(page, 'Role')
async function download(page, target, mimeType = 'application/json') {
  const pending = page.waitForEvent('download')
  await target.click()
  const file = await pending
  return { name: file.suggestedFilename(), buffer: await readFile(await file.path()), mimeType }
}

// Each key is checked against the bilingual script before its target is recorded.
export async function playLesson(page, episode, take) {
  let index = 0
  const visit = async (key, target, action) => {
    assert.equal(episode.chapters[index++]?.key, key, 'Unexpected chapter ' + key)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(target).toBeVisible()
    await take(target, action)
  }
  const click = (key, name, after) => {
    const target = button(page, name)
    return visit(key, target, async () => {
      await target.click()
      await after?.()
    })
  }
  await paths[episode.id](page, visit, click)
  assert.equal(index, episode.chapters.length, 'Missing chapter')
}

async function start(page, visit, click) {
  const project = page.getByRole('region', { name: 'Orion GT' })
  await expect(project).toContainText(/Basis.*ECM_01.*32/)
  await visit('context', project)
  const search = page.getByRole('searchbox', { name: 'Search term' })
  await click('search', /^Search workspace/, () => expect(search).toBeFocused())
  const result = page.getByRole('dialog').getByRole('button', { name: /IdleSpeed/ })
  await visit('query', search, async () => {
    await search.fill('IdleSpeed')
    await expect(result).toBeVisible()
  })
  await visit('open', result, async () => {
    await result.click()
    await expect(raw(page)).toHaveValue('800')
  })
  await expect(page.getByRole('heading', { name: 'Calibration data', level: 1 })).toBeFocused()
  await page.keyboard.press('Tab')
  const jump = button(page, 'Go to selected parameter')
  await expect(jump).toBeFocused()
  await visit('focus', jump, async () => {
    await jump.press('Enter')
    await expect(raw(page)).toBeFocused()
  })
  await visit('draft', raw(page), () => raw(page).fill('842'))
  await click('leave', 'Workspace', () => expect(project).toBeVisible())
  await click('resume', /^Resume · Calibration data/, () => expect(raw(page)).toHaveValue('842'))
  await visit('verify', raw(page))
}

async function variants(page, visit, click) {
  const delta = page.locator('.diff-row').filter({ hasText: 'IdleSpeed' })
  await button(page, 'Variants').click()
  await click('compare', 'Comparison', () => expect(delta).toContainText('+100 rpm'))
  await expect(field(page, 'Variant A')).toHaveValue('Basis')
  await expect(field(page, 'Variant B')).toHaveValue('Winter')
  await visit('delta', delta.getByText('+100 rpm', { exact: true }))
  const sample = button(page, 'Example with 200 variants')
  await click('series', 'Variant series', () => expect(sample).toBeVisible())
  let file
  await visit('example', sample, async () => {
    file = await download(page, sample)
  })
  assert.equal(file.name, 'GT-200.json')
  const choose = page.getByRole('dialog').locator('label.file')
  await click('import', 'Import', () => expect(choose).toBeVisible())
  const name = field(page, 'Local project name')
  await visit('file', choose, async () => {
    await choose.locator('input').setInputFiles(file)
    await expect(name).toBeVisible()
  })
  await visit('name', name, () => name.fill('Fleet training'))
  await click('apply', 'Apply import', () => expect(button(page, 'Switch here')).toBeVisible())
  await click('switch', 'Switch here', () =>
    expect(button(page, /^Projects/)).toContainText('Fleet training'),
  )
  const batch = button(page, 'Commit entire batch · 200')
  await button(page, 'Variants').click()
  await click('preview', 'Variant series', () => expect(batch).toBeDisabled())
  const first = page.locator('.series-entry summary').first()
  await expect(first).toContainText('GT_001')
  await visit('row', first, async () => {
    await first.click()
    await expect(page.locator('.series-values').first()).toContainText('790 → 850')
  })
  await expect(batch).toBeDisabled()
  await visit('guard', batch)
}

async function winter(page, visit, click) {
  const open = button(page, 'View evidence')
  await expect(open).toBeDisabled()
  await visit('missing', page.getByText('Missing · THM_01'))
  const thermal = field(page, 'Thermal management')
  await visit('thermal', thermal, async () => {
    await thermal.check()
    await expect(open).toBeEnabled()
  })
  await click('evidence', 'View evidence', () =>
    expect(page.getByText('2 of 5 xCUs changed')).toBeVisible(),
  )
  const row = page.locator('.diff-row').filter({ hasText: 'EgrLimit' })
  await click('engine', 'Details for ECM_01', () => expect(row).toContainText(/28 %.*26 %/))
  const meta = row.locator('summary')
  await visit('egr', meta, async () => {
    await meta.click()
    await row.scrollIntoViewIfNeeded()
  })
  await button(page, 'Details for ECM_01').click()
  const shift = page.locator('.diff-row').filter({ hasText: 'ShiftUp' })
  await click('gear', 'Details for TCM_01', async () => {
    await expect(shift).toContainText(/3200 rpm.*3300 rpm/)
    await shift.scrollIntoViewIfNeeded()
  })
  const save = button(page, 'Save manifest')
  let file
  await visit('save', save, async () => {
    file = await download(page, save)
    await expect(
      page.getByText(createHash('sha256').update(file.buffer).digest('hex'), { exact: true }),
    ).toBeVisible()
  })
  const ok = page.getByText('Manifest matches')
  await visit('read', page.locator('.vh-upload'), async () => {
    await field(page, 'Verify manifest').setInputFiles(file)
    await expect(ok).toBeVisible()
  })
  await visit('match', page.locator('.vh-status.ok').filter({ has: ok }))
}

async function review(page, visit, click) {
  const select = (user) => visit(user, role(page), () => role(page).selectOption(user))
  await select('engineer')
  await button(page, 'Review & release').click()
  await click('review', 'Review', () =>
    expect(page.locator('.history').first()).toContainText('EgrLimit'),
  )
  await expect(button(page, 'Confirm review')).toBeDisabled()
  await expect(button(page, 'Release revision')).toBeDisabled()
  await visit('blocked', page.getByText('Review by the Type Approval Authority required'))
  await select('authority')
  const reason = 'Checked EgrLimit in the training example'
  await visit('reason', note(page), () => note(page).fill(reason))
  await click('confirm', 'Confirm review', () =>
    expect(page.getByText('Review confirmed', { exact: true })).toBeVisible(),
  )
  await select('pilot')
  const decision = 'Release Basis after EgrLimit review'
  await visit('comment', note(page), () => note(page).fill(decision))
  await click('release', 'Release revision', () =>
    expect(page.getByText('Revision released')).toBeVisible(),
  )
  const entry = page.locator('.audit details').filter({ hasText: decision })
  await click('audit', 'Audit log', async () => {
    await expect(page.getByRole('heading', { name: /SUMS audit/ })).toBeVisible()
    await expect(page.locator('.audit details').filter({ hasText: reason })).toContainText(
      'Type Approval Authority',
    )
    await expect(entry).toContainText('Calibration Pilot')
  })
  const header = entry.locator('summary')
  await visit('record', header, async () => {
    await header.click()
    await expect(entry.locator('pre')).not.toBeEmpty()
  })
  await visit('limit', entry.locator('.evidence'))
}

async function trace(page, visit, click) {
  const panel = page.getByRole('article')
  const status = page.getByRole('status')
  const reverse = page.getByRole('region', { name: 'Reverse lookup' })
  const history = page.getByRole('region', { name: 'Historical decision' })
  await expect(page.getByRole('main')).toContainText(/CR-291.*OrionCold/)
  await expect(panel).toContainText('750–1100 rpm')
  await visit('order', panel.locator('.gt-spec'))
  await click('build', '02 Build & A2L', () => expect(panel).toContainText('BLD-291'))
  await click('delta', '03 Value changes', () => expect(panel).toContainText(/800.*900.*950.*1050/))
  await click('return', '04 CDFX return', () => expect(status).toContainText('7/7'))
  await click('wrong', 'Try winter.cdfx', async () => {
    await expect(button(page, '05 Vehicles')).toBeDisabled()
    await expect(status).toContainText('CDFX · IMP-291')
  })
  await click('right', 'Check return.cdfx', () => expect(status).toContainText('7/7'))
  await click('fleet', '05 Vehicles', () => expect(history).toContainText('DEC-291'))
  const original = await history.innerText()
  await click('thermal', /^Vehicle C /, () => expect(reverse).toContainText('CR-291'))
  await click('withdrawal', '06 Revocation', () =>
    expect(status).toContainText('Review required · B, C'),
  )
  await click('a', /^Vehicle A /, async () => {
    await expect(reverse).toContainText('BENCH-01')
    await expect(reverse).not.toContainText('CR-291')
  })
  await click('b', /^Vehicle B /, () => expect(reverse).toContainText(/BENCH-02.*IMP-291.*CR-291/))
  await click('c', /^Vehicle C /, () => expect(reverse).toContainText(/BENCH-02.*IMP-291.*CR-291/))
  await click('reverse', 'Open order CR-291', () => expect(panel).toContainText('Engineer-12'))
  await click('back', 'Return to vehicle C', () =>
    expect(status).toContainText(/Vehicle C.*BENCH-02.*B, C/),
  )
  assert.equal(await history.innerText(), original)
  await visit('decision', history)
}

async function pilot(page, visit, click) {
  const status = page.getByRole('status')
  const go = async (query) => {
    await page.goto(new URL('./?lang=en&' + query, page.url()).href)
    await expect(status).toBeVisible()
  }
  await expect(status).toContainText(/7\/7.*4 Status changes.*3 Retries/)
  await visit('alm', status)
  await visit('retry', page.getByText(/Step 5 repeats.*version 42/))
  await go('contract=e7&roundtrip=1')
  await expect(status).toContainText('11/11')
  await visit('roundtrip', status)
  await click('unit', 'Wrong unit', () => expect(status).toContainText('UNIT'))
  await go('contract=e7&evidence=1')
  await expect(status).toContainText('5/5')
  await visit('index', status)
  await click('impact', /^After revocation/, () =>
    expect(status).toContainText('REVOKED · SUMS-03'),
  )
  await go('contract=e7&kit=1')
  await expect(status).toContainText(/7\/7.*Independent review.*Pending/)
  await visit('kit', status)
  await go('contract=e8')
  await expect(status).toContainText(/6\/6.*CR-291/)
  await expect(page.getByRole('heading', { name: /Recovery DR-01/ })).toBeVisible()
  await visit('handoff', status)
  const fix = page.getByText('OBS-01 · EXIT', { exact: true })
  await visit('fix', fix, async () => {
    await fix.click()
    const block = page.getByRole('region', { name: 'Deviation' })
    await expect(block).toContainText('FIX-01')
    await block.scrollIntoViewIfNeeded()
  })
  await go('contract=e8&archive=1')
  const match = () => expect(status).toContainText(/Return verified.*12\/12.*7\/7.*6\/6/)
  await match()
  await visit('archive', status)
  const select = page.getByRole('combobox', { name: 'Data set' })
  await visit('open', select, async () => {
    await select.selectOption('blocked')
    await expect(status).toContainText('Handoff still blocked')
  })
  await visit('replay', select, async () => {
    await select.selectOption('sample')
    await match()
  })
}

const paths = { '01': start, '02': variants, '03': winter, '04': review, '05': trace, '06': pilot }
