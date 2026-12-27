import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'
import { read } from './read-bounded.mjs'

let error = 'USAGE'
try {
  const args = process.argv.slice(2)
  if (args.length !== 1 || !args[0] || args[0].startsWith('-')) throw Error()
  error = 'ENGINE'
  const root = fileURLToPath(new URL('../', import.meta.url))
  const {
    module: { readSequence, maxBytes },
  } = await runnerImport('./contracts/e6/conformance.ts', {
    root,
    configFile: false,
    envFile: false,
    logLevel: 'silent',
  })
  error = 'FILE'
  const data = await read(args[0], maxBytes)
  error = 'ENGINE'
  const result = readSequence(data)
  // Diagnostics use codes, step names and fields from the trusted plan only.
  process.stdout.write(JSON.stringify({ version: 1, ...result }) + '\n')
  process.exitCode = result.ok ? 0 : result.issue.code === 'INPUT' ? 1 : 2
} catch (e) {
  process.stdout.write(
    JSON.stringify({ version: 1, ok: false, error: e?.message === 'SIZE' ? 'SIZE' : error }) + '\n',
  )
  process.exitCode = 1
}
