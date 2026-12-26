import { constants, open } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { runnerImport } from 'vite'

function options() {
  const { values, positionals, tokens } = parseArgs({
    options: {
      variant: { type: 'string' },
      'require-released': { type: 'boolean' },
      vehicle: { type: 'string' },
      manifest: { type: 'string' },
      baseline: { type: 'string' },
      'model-sha256': { type: 'string' },
    },
    allowPositionals: true,
    tokens: true,
  })
  const flags = tokens.filter((t) => t.kind === 'option').map((t) => t.name)
  if (
    positionals.length !== 1 ||
    !positionals[0] ||
    new Set(flags).size !== flags.length ||
    Object.values(values).includes('') ||
    !!values.vehicle !== !!values.manifest ||
    (values.vehicle && (values.variant || values['require-released'])) ||
    (values['model-sha256'] !== undefined &&
      (!values.vehicle || !/^[a-f0-9]{64}$/.test(values['model-sha256']))) ||
    (values.baseline && !values.vehicle)
  )
    throw Error('USAGE')
  return {
    path: positionals[0],
    vehicle: values.vehicle,
    manifest: values.manifest,
    baseline: values.baseline,
    modelSha256: values['model-sha256'],
    variant: values.variant,
    released: values['require-released'] ?? false,
  }
}

async function read(path, limit) {
  const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK)
  try {
    const stat = await file.stat()
    if (!stat.isFile()) throw Error('FILE')
    if (stat.size > limit) throw Error('SIZE')
    // Bound the read even if another process extends the file during the check.
    const data = Buffer.alloc(stat.size + 1)
    let n = 0
    while (n < data.length) {
      const count = await file.read(data, n, data.length - n, null)
      if (!count.bytesRead) break
      n += count.bytesRead
    }
    if (n !== stat.size) throw Error('FILE')
    return data.subarray(0, n)
  } finally {
    await file.close()
  }
}

let error = 'USAGE'
try {
  const { path, variant, released, vehicle, manifest, baseline, modelSha256 } = options()
  error = 'ENGINE'
  const root = fileURLToPath(new URL('../', import.meta.url))
  const {
    module: { checkProject, checkVehicle, MAX_BYTES },
  } = await runnerImport('./src/checkProject.ts', {
    root,
    configFile: false,
    envFile: false,
    logLevel: 'silent',
  })
  error = 'FILE'
  const data = await read(path, MAX_BYTES)
  const proof = manifest && (await read(manifest, MAX_BYTES))
  error = 'INVALID'
  const text = new TextDecoder('utf-8', { fatal: true }).decode(data)
  const report = vehicle
    ? await checkVehicle(text, vehicle, proof, baseline, modelSha256)
    : await checkProject(text, variant, released)
  // Keep the install evidence in the manifest, not in build logs.
  if (report.integration) {
    const { id, version, modelSha256, day, passed, checks, units } = report.integration
    report.integration = {
      id,
      version,
      modelSha256,
      day,
      passed,
      checks,
      units: units.map(({ xcu, revision }) => ({ xcu, revision })),
    }
  }
  process.stdout.write(JSON.stringify(report) + '\n')
  process.exitCode = report.ok ? 0 : 2
} catch (e) {
  // A failing job should never print paths, stack traces or snippets from a snapshot.
  if (['UNKNOWN_VARIANT', 'UNKNOWN_VEHICLE', 'SIZE', 'HASH', 'EMPTY'].includes(e?.message))
    error = e.message
  process.stdout.write(JSON.stringify({ version: 1, ok: false, error }) + '\n')
  process.exitCode = 1
}
