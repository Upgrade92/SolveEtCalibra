import { openAsBlob } from 'node:fs'
import { stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'
import { read } from './read-bounded.mjs'

const paths = process.argv.slice(2)
let error = 'USAGE'
try {
  if (paths.length !== 7 || paths.some((p) => !p || p.startsWith('-'))) throw Error()
  error = 'ENGINE'
  const { module: engine } = await runnerImport('./contracts/e7/image-readback.ts', {
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    envFile: false,
    logLevel: 'silent',
  })
  error = 'FILE'
  const entries = ['pin', 'plan', 'a2l', 'map', 'image', 'receipt', 'capture']
  const files = {}
  for (const [index, name] of entries.entries()) {
    const path = paths[index]
    let data
    if (name === 'image') {
      const info = await stat(path)
      if (!info.isFile()) throw Error()
      if (info.size > 96 * 1024 * 1024) throw Error('SIZE')
      // Node's file-backed Blob rejects a file modified between reads.
      data = await openAsBlob(path)
      if (data.size !== info.size) throw Error()
    } else data = await read(path, name === 'a2l' ? 8_000_000 : 256 * 1024)
    files[name] = new File([data], basename(path))
  }
  error = 'ENGINE'
  const result = await engine.checkImageReadback(files)
  process.stdout.write(JSON.stringify({ version: 1, ...result }) + '\n')
  process.exitCode = result.ok ? 0 : result.issue.code === 'INPUT' ? 1 : 2
} catch (e) {
  process.stdout.write(
    JSON.stringify({ version: 1, ok: false, error: e?.message === 'SIZE' ? 'SIZE' : error }) + '\n',
  )
  process.exitCode = 1
}
