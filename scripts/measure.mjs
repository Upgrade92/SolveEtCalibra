import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { cpus, availableParallelism } from 'node:os'

const history = process.env.MEASURE_HISTORY === '1'
const dashboard = process.env.MEASURE_DASHBOARD === '1'
const peers = process.env.MEASURE_PEERS === '1'
const variants = Number(process.env.MEASURE_VARIANTS ?? 200)
const phases = process.env.MEASURE_PHASES === '1'
const sizes = (process.env.MEASURE_SIZES ?? (history ? '100,1000' : '1024,10000'))
  .split(',')
  .map(Number)
const runs = Number(process.env.MEASURE_RUNS ?? 3)
if (
  ((dashboard || peers) && !history) ||
  (history && phases) ||
  !Number.isSafeInteger(variants) ||
  variants < 3 ||
  variants > 1000 ||
  !sizes.every((n) => Number.isSafeInteger(n) && n >= 12 && n <= (history ? 10000 : 100000)) ||
  !Number.isSafeInteger(runs) ||
  runs < 1
)
  throw Error('Invalid measurement parameters')
const server = await preview({
  build: { outDir: process.env.MEASURE_DIST ?? 'dist' },
  preview: { host: '127.0.0.1', port: 4192, strictPort: true },
})
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  })
  console.log(
    JSON.stringify({
      chromium: browser.version(),
      cpu: cpus()[0]?.model,
      workers: availableParallelism(),
      sizes,
      mode: history ? 'history' : phases ? 'phases' : 'frames',
      runs,
    }),
  )
  for (const size of sizes) {
    if (history) {
      const { makeHistory, historyRun } = await import('./history.mjs')
      const data = await makeHistory(size, variants)
      for (let run = 1; run <= runs; run++)
        console.log(
          JSON.stringify({ size, run, ...(await historyRun(browser, data, dashboard, peers)) }),
        )
      continue
    }
    for (let i = phases ? 1 : 0; i <= runs; i++) {
      const sample = await scenario(
        browser,
        size,
        phases ? 'phases' : i === 0 ? 'traffic' : 'frames',
      )
      console.log(JSON.stringify({ size, run: i, ...sample }))
    }
  }
} finally {
  await browser?.close()
  await server.close()
}

// Only run 0 measures messages. The frame runs do not serialize any messages for measurement.
function captureMessages() {
  const size = (obj) => new TextEncoder().encode(JSON.stringify(obj)).byteLength
  window.traffic = []
  window.Worker = class extends Worker {
    constructor(...args) {
      super(...args)
      this.ops = new Map()
      this.addEventListener('message', ({ data }) => {
        const call = this.ops.get(data.id)
        if (call) window.traffic.push({ ...call, reply: size(data) })
        this.ops.delete(data.id)
      })
    }
    postMessage(data, ...args) {
      this.ops.set(data.id, {
        op: data.request.op,
        request: size(data),
        file: data.request.file?.size ?? 0,
      })
      return super.postMessage(data, ...args)
    }
  }
}
// A separate run keeps request tracking and DOM observation out of frame measurements.
// Only the synthetic scenario is supported. Never record request or response content.
function capturePhases() {
  window.phases = []
  window.Worker = class extends Worker {
    constructor(...args) {
      super(...args)
      this.calls = new Map()
      this.addEventListener('message', ({ data }) => {
        const call = this.calls.get(data.id)
        if (!call) return
        this.calls.delete(data.id)
        const received = performance.now()
        const round = (ms) => Number(ms.toFixed(2))
        const item = { op: call.op, replyMs: round(received - call.start) }
        window.phases.push(item)
        if ('error' in data) throw Error('Worker error during timing')
        const { op } = call
        const result = data.result
        const key = op === 'catalogue' ? result.detail?.key : result.first?.detail?.key
        const ready = () => {
          if (op === 'import')
            return document
              .querySelector('dialog .info')
              ?.textContent.includes(String(result.count))
          if (document.querySelector('dialog,.catalogue[aria-busy=true],.detail[inert]'))
            return false
          if (!key || document.querySelector('.detail code')?.textContent !== key) return false
          return (
            op !== 'apply' ||
            document.querySelector('.detail .last p')?.textContent ===
              result.first.detail.last?.note
          )
        }
        const observer = new MutationObserver(() => {
          if (!ready()) return
          observer.disconnect()
          item.domMs = round(performance.now() - received)
          requestAnimationFrame(() => {
            item.frameMs = round(performance.now() - call.start)
          })
        })
        observer.observe(document.body, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
        })
      })
    }
    postMessage(data, ...args) {
      const op = data.request.op
      if (['open', 'import', 'confirm', 'apply', 'catalogue', 'select'].includes(op))
        this.calls.set(data.id, { op, start: performance.now() })
      return super.postMessage(data, ...args)
    }
  }
}

async function scenario(browser, size, mode) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  if (mode === 'traffic') await page.addInitScript(captureMessages)
  if (mode === 'phases') await page.addInitScript(capturePhases)
  try {
    await page.goto('http://127.0.0.1:4192/?view=editor')
    const button = (name) => page.getByRole('button', { name, exact: true })
    const source = `/begin PROJECT T "" /begin MODULE Load ""
 /begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT
 /begin CHARACTERISTIC T "Probe" VAL_BLK 0 L 0 NO_COMPU_METHOD 0 255 MATRIX_DIM ${size} /end CHARACTERISTIC
 /end MODULE /end PROJECT`
    await button('Import').click()
    const dialog = page.getByRole('dialog')
    if (mode === 'frames')
      await page.evaluate(
        () =>
          new Promise((done) => {
            window.times = []
            const frame = () => {
              window.times.push(performance.now())
              if (window.times.length === 1) done()
              window.frameID = requestAnimationFrame(frame)
            }
            window.frameID = requestAnimationFrame(frame)
          }),
      )
    await dialog
      .locator('input[type=file]')
      .setInputFiles({ name: 'load.a2l', mimeType: 'text/plain', buffer: Buffer.from(source) })
    await dialog.getByLabel('Variante', { exact: true }).fill('Test' + size)
    await dialog.getByLabel('Kommentar').fill('Leistungsmessung')
    await button('Import übernehmen').click()
    await dialog.waitFor({ state: 'hidden' })
    const waitForKey = (key) =>
      page
        .locator('.detail:not([inert])')
        .getByText(key, { exact: true })
        .waitFor({ state: 'visible' })
    await waitForKey('T[0]')
    for (const [value, key] of [
      ['T[10]', 'T[10]'],
      ['T[5]', 'T[5]'],
      ['Probe', 'T[0]'],
      ['T[11]', 'T[11]'],
      ['', 'T[0]'],
    ]) {
      await page.getByLabel('Parameter suchen').fill(value)
      await waitForKey(key)
    }
    await page.getByLabel('Rohwert', { exact: true }).fill('17')
    await page.getByLabel('Kommentar', { exact: true }).fill('Messwert')
    await button('Änderung speichern').click()
    await page.getByText('Messwert', { exact: true }).first().waitFor({ state: 'visible' })
    const variant = page.getByLabel('Aktive Variante')
    await variant.selectOption('Basis')
    await waitForKey('IdleSpeed')
    await variant.selectOption('Test' + size)
    await waitForKey('T[0]')
    if ((await page.getByLabel('Rohwert', { exact: true }).inputValue()) !== '17')
      throw Error('Stale value')
    if (mode === 'phases') {
      const steps = await page.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done(window.phases))),
          ),
      )
      const expected = [
        'open',
        'import',
        'confirm',
        'catalogue',
        'catalogue',
        'catalogue',
        'catalogue',
        'apply',
        'select',
        'select',
      ]
      if (
        steps.length !== expected.length ||
        steps.some(
          (step, i) =>
            step.op !== expected[i] ||
            ![step.replyMs, step.domMs, step.frameMs].every((x) => Number.isFinite(x) && x >= 0),
        )
      )
        throw Error('Incomplete phase observations ' + JSON.stringify(steps))
      return { steps }
    }
    if (mode === 'traffic') return { traffic: await page.evaluate(() => window.traffic) }
    const times = await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              cancelAnimationFrame(window.frameID)
              done(window.times)
            }),
          ),
        ),
    )
    const gaps = times
      .slice(1)
      .map((t, i) => t - times[i])
      .sort((a, b) => a - b)
    const at = (q) => Number(gaps[Math.ceil(q * gaps.length) - 1].toFixed(1))
    return {
      frames: gaps.length,
      durationMs: Number((times.at(-1) - times[0]).toFixed(1)),
      p50: at(0.5),
      p95: at(0.95),
      max: at(1),
      over33ms: gaps.filter((d) => d > 33.4).length,
    }
  } finally {
    await page.close()
  }
}
