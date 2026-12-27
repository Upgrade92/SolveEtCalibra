import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'
import { read } from './read-bounded.mjs'

// The entry point fixes both the local module and the reader. Command line
// arguments can only name bounded input files.
export async function checkFiles(entry, reader, paths, arity) {
  let error = 'USAGE'
  try {
    if (paths.length !== arity || paths.some((path) => !path || path.startsWith('-'))) throw Error()
    error = 'ENGINE'
    const { module: engine } = await runnerImport(entry, {
      root: fileURLToPath(new URL('../', import.meta.url)),
      configFile: false,
      envFile: false,
      logLevel: 'silent',
    })
    error = 'FILE'
    const inputs = []
    for (const path of paths) inputs.push(await read(path, engine.maxBytes))
    error = 'ENGINE'
    const result = await engine[reader](...inputs)
    process.stdout.write(JSON.stringify({ version: 1, ...result }) + '\n')
    process.exitCode = result.ok ? 0 : result.issue.code === 'INPUT' ? 1 : 2
  } catch (e) {
    process.stdout.write(
      JSON.stringify({ version: 1, ok: false, error: e?.message === 'SIZE' ? 'SIZE' : error }) +
        '\n',
    )
    process.exitCode = 1
  }
}
