import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'
import { read } from './read-bounded.mjs'

let error = 'USAGE'
try {
  const args = process.argv.slice(2)
  const recovery = args[0] === '--recovery'
  if (recovery) args.shift()
  if (args.length !== (recovery ? 2 : 1) || args.some((path) => !path || path.startsWith('-')))
    throw Error()
  error = 'ENGINE'
  const root = fileURLToPath(new URL('../', import.meta.url))
  const { module: engine } = await runnerImport(
    recovery ? './contracts/e6/recovery.ts' : './contracts/e6/conformance.ts',
    {
      root,
      configFile: false,
      envFile: false,
      logLevel: 'silent',
    },
  )
  error = 'FILE'
  const data = await read(args[0], engine.maxBytes)
  const states = recovery ? await read(args[1], engine.maxBytes) : undefined
  error = 'ENGINE'
  const result = recovery ? await engine.readRecovery(data, states) : engine.readSequence(data)
  // Diagnostics use codes, step names and fields from the trusted plan only.
  process.stdout.write(JSON.stringify({ version: 1, ...result }) + '\n')
  process.exitCode = result.ok ? 0 : result.issue.code === 'INPUT' ? 1 : 2
} catch (e) {
  process.stdout.write(
    JSON.stringify({ version: 1, ok: false, error: e?.message === 'SIZE' ? 'SIZE' : error }) + '\n',
  )
  process.exitCode = 1
}
