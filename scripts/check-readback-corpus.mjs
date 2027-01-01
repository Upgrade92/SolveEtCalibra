import { openAsBlob } from 'node:fs'
import { lstat, opendir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

async function local(path) {
  const stat = await lstat(path)
  if (!stat.isFile()) throw Error()
  const data = await openAsBlob(path)
  if (data.size !== stat.size) throw Error()
  return new File([data], basename(path))
}

const args = process.argv.slice(2)
let error = 'USAGE'
try {
  if (args.length !== 2 || args.some((a) => !a || a.startsWith('-'))) throw Error()
  const [reference, folder] = args
  error = 'ENGINE'
  const { module: engine } = await runnerImport('./contracts/e7/readback-corpus.ts', {
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    envDir: false,
    logLevel: 'silent',
  })
  error = 'FILE'
  const pin = await local(reference)
  if (!(await lstat(folder)).isDirectory()) throw Error()
  const files = []
  for await (const entry of await opendir(folder)) {
    if (!entry.isFile() || files.length >= engine.maxCorpusFiles) throw Error()
    files.push(await local(join(folder, entry.name)))
  }
  error = 'ENGINE'
  const result = await engine.checkReadbackCorpus(pin, files)
  process.stdout.write(JSON.stringify({ version: 1, ...result }) + '\n')
  process.exitCode = result.ok ? 0 : result.issue.code === 'INPUT' ? 1 : 2
} catch {
  process.stdout.write(JSON.stringify({ version: 1, ok: false, error }) + '\n')
  process.exitCode = 1
}
