import { navigate } from './navigation'
import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join, relative, resolve } from 'node:path'

const mime: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
}
function files(dir: string) {
  const entries = new Map<string, Buffer>()
  for (const file of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue
    const path = join(file.parentPath, file.name)
    entries.set('/app/' + relative(dir, path).replaceAll('\\', '/'), readFileSync(path))
  }
  return entries
}
test('a complete update reaches new tabs without discarding an open draft or older assets', async ({
  context,
  page,
}) => {
  const dir = mkdtempSync(join(tmpdir(), 'sec-offline-'))
  let active = files('dist')
  const current = active
  const server = createServer((req, res) => {
    const path = req.url === '/app/' ? '/app/index.html' : req.url!
    const body = active.get(path)
    if (!body) {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('Missing document')
      return
    }
    res.writeHead(200, {
      'content-type': mime[extname(path)] ?? 'application/octet-stream',
      'cache-control': path.endsWith('.html') ? 'max-age=600' : 'no-store',
    })
    res.end(body)
  })
  try {
    // Use the real production cache builder for both versions and the same browser origin.
    const dist = join(dir, 'dist')
    cpSync('dist', dist, { recursive: true })
    symlinkSync(resolve('node_modules'), join(dir, 'node_modules'), 'junction')
    const html = join(dist, 'index.html')
    writeFileSync(html, readFileSync(html, 'utf8').replace('<title>', '<title>Vorversion · '))
    writeFileSync(join(dist, 'assets', 'previous.txt'), 'previous')
    // A previous release also cached two HTML pages. Neither may reappear after activation.
    for (const directory of ['portfolio', 'portfolio/en']) {
      mkdirSync(join(dist, directory), { recursive: true })
      writeFileSync(join(dist, directory, 'index.html'), '<h1>Retired page</h1>')
    }
    execFileSync(process.execPath, [resolve('scripts/offline.mjs')], { cwd: dir })
    active = files(dist)
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    if (!address || typeof address === 'string') throw Error('Missing local server')
    const url = 'http://127.0.0.1:' + address.port + '/app/'
    await page.goto(url)
    await page.getByRole('button', { name: 'Kalibrierung öffnen' }).click()
    await expect(page).toHaveTitle(/Vorversion/)
    const draft = page.getByRole('textbox', { name: 'Kommentar', exact: true })
    await draft.fill('Entwurf im ersten Tab')
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    await expect(page.getByText(/Neue Version verfügbar/)).toHaveCount(0)
    active = current
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready
      await reg.update()
    })
    await expect(page.getByText(/Neue Version verfügbar/)).toBeVisible()
    await expect(draft).toHaveValue('Entwurf im ersten Tab')
    const probe = await context.newPage()
    for (const path of ['portfolio/', 'portfolio/en/']) {
      expect((await probe.goto(url + path))?.status()).toBe(404)
    }
    await probe.close()
    await context.setOffline(true)
    const fresh = await context.newPage()
    await fresh.goto(url)
    await fresh.getByRole('button', { name: 'Kalibrierung öffnen' }).click()
    await expect(fresh).toHaveTitle('SolveEtCalibra · Kalibrierdaten')
    await navigate(fresh, 'Aufgaben')
    await expect(fresh.getByRole('heading', { name: 'Aufgaben', level: 1 })).toBeVisible()
    expect(await page.evaluate(async () => (await fetch('./assets/previous.txt')).text())).toBe(
      'previous',
    )
    await expect(draft).toHaveValue('Entwurf im ersten Tab')
  } finally {
    server.close()
    server.closeAllConnections()
    rmSync(dir, { recursive: true, force: true })
  }
})
