import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'
import { read } from './read-bounded.mjs'

const [agreement, ...parts] = process.argv.slice(2)
let error = 'USAGE'
try {
  if (
    !agreement ||
    agreement.startsWith('-') ||
    parts.length < 3 ||
    parts.length > 17 ||
    parts.length % 2 !== 1 ||
    parts.some((p) => !p || p.startsWith('-'))
  )
    throw Error()
  error = 'ENGINE'
  const { module: engine } = await runnerImport('./contracts/e7/evidence-package.ts', {
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    envFile: false,
    logLevel: 'silent',
  })
  error = 'FILE'
  const spec = await read(agreement, engine.maxBytes)
  const files = []
  for (const path of parts) files.push(await read(path, engine.maxBytes))
  error = 'EXPORT'
  const result = await engine.createEvidencePackage(spec, files)
  process.stdout.write(result)
} catch (e) {
  process.stderr.write(
    JSON.stringify({
      version: 1,
      ok: false,
      error: e?.message === 'SIZE' ? 'SIZE' : error,
      ...(e?.issue ? { issue: e.issue } : {}),
    }) + '\n',
  )
  process.exitCode = error === 'EXPORT' && e?.issue && e.issue.code !== 'INPUT' ? 2 : 1
}
