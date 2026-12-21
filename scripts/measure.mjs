import { chromium } from '@playwright/test'
import { preview } from 'vite'
const server = await preview({ preview: { host: '127.0.0.1', port: 4192, strictPort: true } })
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  await page.goto('http://127.0.0.1:4192/')
  const button = (name) => page.getByRole('button', { name, exact: true })
  for (const size of [1024, 10000]) {
    await button('Import').click()
    const dialog = page.getByRole('dialog')
    const source = `/begin PROJECT T "" /begin MODULE Load ""
 /begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT
 /begin CHARACTERISTIC T "Probe" VAL_BLK 0 L 0 NO_COMPU_METHOD 0 255 MATRIX_DIM ${size} /end CHARACTERISTIC
 /end MODULE /end PROJECT`
    await page.evaluate(() => {
      window.times = []
      window.frame = () => {
        window.times.push(performance.now())
        window.id = requestAnimationFrame(window.frame)
      }
      window.id = requestAnimationFrame(window.frame)
    })
    await dialog
      .locator('input[type=file]')
      .setInputFiles({ name: 'load.a2l', mimeType: 'text/plain', buffer: Buffer.from(source) })
    await dialog.getByLabel('Variante', { exact: true }).fill('Test' + size)
    await dialog.getByLabel('Kommentar').fill('Leistungsmessung')
    await button('Import übernehmen').click()
    await dialog.waitFor({ state: 'hidden' })
    for (const value of ['T[10]', 'T[5]', 'Probe', 'T[0]', ''])
      await page.getByLabel('Parameter suchen').fill(value)
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    )
    const times = await page.evaluate(() => {
      cancelAnimationFrame(window.id)
      return window.times
    })
    const gaps = times
      .slice(1)
      .map((t, i) => t - times[i])
      .sort((a, b) => a - b)
    const at = (q) => Number(gaps[Math.ceil(q * gaps.length) - 1].toFixed(1))
    console.log(
      JSON.stringify({
        size,
        frames: gaps.length,
        p50: at(0.5),
        p95: at(0.95),
        max: at(1),
        over33ms: gaps.filter((d) => d > 33.4).length,
      }),
    )
  }
} finally {
  await browser?.close()
  await server.close()
}
