import { runnerImport } from 'vite'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

// Keep fixture generation outside the measured interval and use real domain commands.
export async function makeHistory(edits, variants) {
  const load = async (path) => (await runnerImport(path, { configFile: false })).module
  const { demo } = await load('./src/reports.ts')
  const { apply } = await load('./src/core.ts')
  const { toJSON } = await load('./src/database.ts')
  // Preserve the original benchmark journal across demo revisions.
  let p = await demo(false)
  async function send(cmd) {
    p = await apply(
      p,
      cmd,
      'pilot',
      'Lasttest',
      new Date(Date.UTC(2026, 1, 1, 0, 0, p.log.length)).toISOString(),
    )
  }
  let raw = 800
  for (let i = 0; i < edits; i++) {
    raw = 801 + (i % 97)
    await send({ kind: 'write', v: 'Basis', patch: { IdleSpeed: raw } })
  }
  for (let i = 3; i < variants; i++) {
    const id = 'Stand_' + String(i).padStart(4, '0')
    await send({ kind: 'branch', v: 'Basis', id })
    await send({
      kind: 'write',
      v: id,
      patch: { IdleSpeed: i % 10 === 0 ? 1250 : 900 + (i % 100) },
    })
  }
  assert.equal(Object.keys(p.variants).length, variants)
  return { buffer: Buffer.from(toJSON(p)), events: p.log.length, raw, variants }
}

// Only attach to the dedicated worker of this local, synthetic Playwright page.
async function memory(browser, page) {
  const main = await page.context().newCDPSession(page)
  const cdp = await browser.newBrowserCDPSession()
  try {
    const url = page
      .workers()
      .find((w) => w.url().includes('/engine.worker-'))
      ?.url()
    assert(url && new URL(url).origin === new URL(page.url()).origin)
    const targets = (await cdp.send('Target.getTargets')).targetInfos
    const worker =
      targets.find((t) => t.type === 'worker' && t.url === url && t.attached) ??
      targets.find((t) => t.type === 'worker' && t.url === url)
    assert(worker, 'No engine worker')
    const { sessionId } = await cdp.send('Target.attachToTarget', {
      targetId: worker.targetId,
      flatten: false,
    })
    async function send(id, method) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => finish(new Error('Worker metrics timed out')), 10000)
        function finish(error, result) {
          clearTimeout(timer)
          cdp.off('Target.receivedMessageFromTarget', receive)
          if (error) reject(error)
          else resolve(result)
        }
        function receive(event) {
          if (event.sessionId !== sessionId) return
          const data = JSON.parse(event.message)
          if (data.id === id) finish(data.error, data.result)
        }
        cdp.on('Target.receivedMessageFromTarget', receive)
        cdp
          .send('Target.sendMessageToTarget', {
            sessionId,
            message: JSON.stringify({ id, method }),
          })
          .catch(finish)
      })
    }
    await main.send('HeapProfiler.collectGarbage')
    await send(1, 'HeapProfiler.collectGarbage')
    const ui = await main.send('Runtime.getHeapUsage')
    const engine = await send(2, 'Runtime.getHeapUsage')
    await cdp.send('Target.detachFromTarget', { sessionId })
    assert(ui.usedSize > 0 && engine.usedSize > 0)
    return { uiHeapBytes: ui.usedSize, workerHeapBytes: engine.usedSize }
  } finally {
    await cdp.detach()
    await main.detach()
  }
}

export async function historyRun(browser, fixture, dashboard, peers) {
  const { buffer, raw, events, variants } = fixture
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const round = (x) => Number(x.toFixed(1))
  try {
    await page.goto('http://127.0.0.1:4192/?view=editor')
    await button('Import').click()
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'history.json', mimeType: 'application/json', buffer })
    await page
      .getByRole('dialog')
      .getByText(new RegExp(events + ' Ereignisse'))
      .waitFor()
    await page.getByRole('checkbox').check()
    await button('Import übernehmen').click()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await page.context().setOffline(true)
    const clock = performance.now()
    await page.reload()
    const field = page.getByLabel('Rohwert', { exact: true })
    await field.waitFor()
    const offlineMs = round(performance.now() - clock)
    assert.equal(await field.inputValue(), String(raw))
    assert.equal(await page.getByLabel('Aktive Variante').getByRole('option').count(), variants)
    const heap = await memory(browser, page)
    let overview
    if (dashboard) {
      const start = performance.now()
      await button('Projektübersicht').click()
      await page
        .getByText('1–' + Math.min(12, variants) + ' von ' + variants, { exact: true })
        .waitFor()
      overview = { dashboardMs: round(performance.now() - start), ...(await memory(browser, page)) }
    }
    let screening
    if (peers) {
      await button('Vergleich').click()
      await button('Variantenprüfung').click()
      await button('Alle Treffer wählen').click()
      const eligible = variants - 2
      const usable = eligible - Math.floor((variants - 1) / 10)
      assert.equal(await page.getByRole('checkbox', { checked: true }).count(), eligible)
      const start = performance.now()
      await button('Gruppe prüfen').click()
      await page.getByText('1–12 von 14', { exact: true }).waitFor()
      const checkMs = round(performance.now() - start)
      await page.getByLabel('Parameter suchen', { exact: true }).fill('IdleSpeed')
      await page.getByText('1–1 von 1', { exact: true }).waitFor()
      await page
        .locator('.peer-row')
        .getByText(usable + ' / ' + eligible, { exact: true })
        .waitFor()
      await button('Einzelwerte IdleSpeed').click()
      await page.locator('.peer-entry').first().waitFor()
      screening = { eligible, usableIdleSpeed: usable, checkMs }
      await button('Kalibrierdaten').click()
    }
    await button('Export').click()
    const wait = page.waitForEvent('download')
    await button('Projekt als JSON').click()
    const copy = await readFile(await (await wait).path())
    assert(copy.equals(buffer), 'Journal changed on offline reload')
    return {
      variants,
      events,
      jsonBytes: buffer.length,
      offlineMs,
      ...heap,
      overview,
      screening,
      identical: true,
    }
  } finally {
    await page.close()
  }
}
