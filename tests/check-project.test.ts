import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtemp, readFile, rm, truncate, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { toJSON, MAX_BYTES } from '../src/database'
import { demo } from '../src/reports'
import { empty, tip } from '../src/core'
import { create, write } from './fixture'
import { summarize } from '../src/overview'

const cli = resolve('scripts/check-project.mjs')
let dir: string, sample: string
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'sec-gate-'))
  sample = toJSON(await demo())
  await writeFile(join(dir, 'sample.json'), sample)
})
afterAll(async () => {
  if (dir) await rm(dir, { recursive: true, force: true })
})
function run(status: number, ...args: string[]) {
  const r = spawnSync(process.execPath, [cli, ...args], {
    cwd: dir,
    encoding: 'utf8',
    timeout: 15000,
  })
  expect(r.error).toBeUndefined()
  expect(r.status, r.stderr + ' ' + r.stdout.slice(0, 200)).toBe(status)
  expect(r.stdout.trim().split('\n')).toHaveLength(1)
  expect(r.stdout + r.stderr).not.toContain(dir)
  expect(r.stdout + r.stderr).not.toMatch(
    /ASAP2_VERSION|Warmlauf|EgrLimit|RXSWIN|OR-GT-001|"patch"/,
  )
  return JSON.parse(r.stdout)
}
describe('project checks in CI', () => {
  it('agrees with the dashboard, rejects an open review and keeps the file intact', async () => {
    const p = await demo()
    const json = run(2, 'sample.json')
    expect(json).toMatchObject({ version: 1, ok: false, policy: 'ready', head: tip(p) })
    expect(json.variants).toHaveLength(3)
    summarize(p).forEach(({ variant, head, status, missing, flagged, review }, i) => {
      expect(json.variants[i]).toMatchObject({
        variant,
        head,
        status,
        missing,
        flagged,
        review,
        passed: status !== 'blocked',
      })
    })
    expect(await readFile(join(dir, 'sample.json'), 'utf8')).toBe(sample)
  })
  it('distinguishes readiness from recorded release for a selected variant', () => {
    const ready = run(0, 'sample.json', '--variant', 'Winter')
    expect(ready.ok).toBe(true)
    expect(ready.variants).toHaveLength(1)
    expect(run(2, 'sample.json', '--variant', 'Winter', '--require-released')).toMatchObject({
      ok: false,
      policy: 'released',
      variants: [{ status: 'ready', passed: false }],
    })
    expect(run(0, '--require-released', '--variant', 'Getriebe', 'sample.json')).toMatchObject({
      ok: true,
      policy: 'released',
      variants: [{ status: 'released', passed: true }],
    })
  })
  it('blocks missing and out-of-range data', async () => {
    await writeFile(
      join(dir, 'invalid-values.json'),
      toJSON(await write(await create(), { X: 255 })),
    )
    expect(run(2, 'invalid-values.json').variants).toMatchObject([
      { status: 'blocked', missing: 1, flagged: 1, passed: false },
    ])
  })
  it('validates the full journal before filtering out a tampered variant', async () => {
    await writeFile(join(dir, 'tampered.json'), sample.replace('Warmlauf', 'MALFORMED'))
    expect(run(1, 'tampered.json', '--variant', 'Getriebe')).toEqual({
      version: 1,
      ok: false,
      error: 'HASH',
    })
    await writeFile(join(dir, 'empty.json'), toJSON(empty()))
    expect(run(1, 'empty.json').error).toBe('EMPTY')
    expect(run(1, 'sample.json', '--variant', 'Porch').error).toBe('UNKNOWN_VARIANT')
  })
  it('rejects invalid arguments, inaccessible, oversize and malformed inputs with no internal trace', async () => {
    expect(run(1, 'sample.json', '--release').error).toBe('USAGE')
    expect(run(1, 'sample.json', '--variant', 'Winter', '--variant', 'Getriebe').error).toBe(
      'USAGE',
    )
    expect(run(1, 'not-there.json').error).toBe('FILE')
    expect(run(1, '.').error).toBe('FILE')
    const file = join(dir, 'bad.json')
    await writeFile(file, 'not JSON')
    expect(run(1, 'bad.json').error).toBe('INVALID')
    await writeFile(file, Buffer.from([0xff]))
    expect(run(1, 'bad.json').error).toBe('INVALID')
    await truncate(file, MAX_BYTES + 1)
    expect(run(1, 'bad.json').error).toBe('SIZE')
  }, 15000)
})
