import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'
import { read } from './read-bounded.mjs'

const paths = process.argv.slice(2)
let error = 'USAGE'
try {
  const [path] = paths
  if (paths.length !== 1 || !path || path.startsWith('-')) throw Error()
  error = 'ENGINE'
  const { module: engine } = await runnerImport('./contracts/e8/pilot-archive.ts', {
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    envDir: false,
    logLevel: 'silent',
  })
  error = 'FILE'
  const bytes = await read(path, engine.maxBytes)
  error = 'EXPORT'
  const archive = await engine.createPilotArchive(bytes)
  process.stdout.write(archive)
} catch (e) {
  process.stderr.write(
    JSON.stringify({
      version: 1,
      ok: false,
      error: ['SIZE', 'FORM', 'SOURCE', 'REPLAY'].includes(e?.message) ? e.message : error,
    }) + '\n',
  )
  process.exitCode = 1
}
