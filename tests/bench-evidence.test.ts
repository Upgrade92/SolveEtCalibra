import { it, expect, describe } from 'vitest'
import { apply, composition, head, sha, tip, type Project } from '../src/core'
import { benchStatus } from '../src/bench'
import { manifest } from '../src/vehicleEvidence'
import { checkProject } from '../src/checkProject'
import init from 'sql.js'
import { fromJSON, toJSON, fromDB, toDB } from '../src/database'
import { harness } from './readonly'
import { seed, send, write, source } from './fixture'
const v = 'Base',
  day = '2026-01-01'
const policy = { kind: 'benchPolicy', v, bench: 'Dyno7', setup: 'Cold2', version: 1 } as const
const release = { kind: 'release', v } as const
async function setup() {
  return send(await seed(), policy, 'authority')
}
async function artifact(p: Project, changes: Record<string, string> = {}) {
  const text = JSON.stringify({
    format: 'solve-et-calibra/bench/1',
    id: 'Run1',
    xcu: 'ECM',
    revision: head(p, v).hash,
    policy: p.bench!.policies.ECM!.hash,
    bench: 'Dyno7',
    setup: 'Cold2',
    date: day,
    until: '2099-12-31',
    result: 'pass',
    summary: 'Synthetic',
    ...changes,
  })
  return { kind: 'benchReport', v, text, digest: await sha(text) } as const
}
describe('P4.22 · required test bench evidence', () => {
  it('requires an independently pinned file, exact revision and authority, persists it but never inherits evidence after an edit', async () => {
    let p = await setup()
    const doc = await artifact(p)
    await expect(send(p, release)).rejects.toThrow('BENCH_REQUIRED')
    await expect(send(p, doc)).rejects.toThrow('FORBIDDEN')
    await expect(send(p, { ...doc, text: doc.text + ' ' }, 'authority')).rejects.toThrow(
      'BENCH_HASH',
    )
    await expect(
      harness(p)({ op: 'apply', cmd: doc, user: 'authority', note: 'direct', expected: tip(p) }),
    ).rejects.toThrow('CONFIRM')
    p = await send(p, doc, 'authority')
    expect(benchStatus(p, v, day)?.reason).toBe('PASS')
    await expect(send(p, doc, 'authority')).rejects.toThrow('DUPLICATE')
    p = await fromJSON(toJSON(await send(p, release)))
    expect((await checkProject(toJSON(p), v, true)).ok).toBe(true)
    p = await write(p, { X: 3 })
    expect(benchStatus(p, v, day)?.reason).toBe('MISSING')
    await expect(send(p, doc, 'authority')).rejects.toThrow('BENCH_SCOPE')
    await expect(send(p, release)).rejects.toThrow('BENCH_REQUIRED')
  })
  it('rejects duplicate and unknown fields and preserves the exact UTF-8 bytes through SQLite', async () => {
    const p = await setup()
    const { text } = await artifact(p)
    const attach = async (text: string) =>
      send(p, { kind: 'benchReport', v, text, digest: await sha(text) }, 'authority')
    for (const prefix of ['"result":"fail",', '"r\\u0065sult":null,', '"comment":"extra",']) {
      await expect(attach('{' + prefix + text.slice(1))).rejects.toThrow('BENCH_FORMAT')
    }
    const original = text.replace('Synthetic', 'Pr\\u00fcfung \\"Eis\\" · -20 °C') + '\r\n'
    const q = await attach(original)
    const sql = await init()
    const restored = await fromDB(sql, toDB(sql, q))
    expect(benchStatus(restored, v, day)?.receipt).toMatchObject({
      summary: 'Prüfung "Eis" · -20 °C',
      digest: await sha(original),
    })
    expect(tip(restored)).toBe(tip(q))
  })
  it.each(['revision', 'policy', 'bench', 'xcu', 'setup', 'date', 'until'])(
    'fails closed on a different %s',
    async (field) => {
      const p = await setup()
      const bad =
        field === 'date'
          ? '2026-01-02'
          : field === 'until'
            ? '2025-12-31'
            : ['revision', 'policy'].includes(field)
              ? 'a'.repeat(64)
              : 'Other'
      await expect(send(p, await artifact(p, { [field]: bad }), 'authority')).rejects.toThrow(
        'BENCH_SCOPE',
      )
    },
  )
  it('rejects expired, replaced and failed evidence without falling back to an earlier pass', async () => {
    let p = await setup()
    await expect(send(p, policy, 'authority')).rejects.toThrow('BENCH_VERSION')
    p = await send(p, await artifact(p, { until: day }), 'authority')
    expect(benchStatus(p, v, day)?.reason).toBe('PASS')
    await expect(apply(p, release, 'pilot', 'Late', '2026-01-02T00:00:00.000Z')).rejects.toThrow(
      'BENCH_REQUIRED',
    )
    const updated = await send(p, { ...policy, version: 2 }, 'authority')
    expect(benchStatus(updated, v, day)?.reason).toBe('POLICY')
    p = await send(p, await artifact(p, { id: 'Run2', result: 'fail' }), 'authority')
    expect(benchStatus(p, v, day)?.reason).toBe('FAIL')
    await expect(send(p, release)).rejects.toThrow('BENCH_REQUIRED')
  })
  it('blocks new use after revocation, retains the original vehicle proof and covers aliases', async () => {
    let p = await setup()
    const doc = await artifact(p)
    p = await send(p, doc, 'authority')
    p = await send(p, release)
    p = await send(p, { kind: 'branch', v, id: 'Alias' })
    p = await send(p, { kind: 'create', xcu: 'TCM', v: 'Box', source: source() })
    p = await write(p, { X: 3, Y: 7 }, 'pilot', 'Box')
    p = await send(p, { ...release, v: 'Box' })
    const vehicle = { kind: 'vehicle', id: 'GT', variants: ['Alias', 'Box'] } as const
    p = await send(p, { ...vehicle, variants: [...vehicle.variants] })
    const before = await manifest(p, 'GT')
    expect(before).toMatchObject({
      format: 'solve-et-calibra/vehicle/3',
      bench: { ECM: { id: 'Run1', digest: doc.digest } },
    })
    p = await send(p, { kind: 'revokeBench', id: 'Run1', v }, 'authority')
    expect(composition(p, ['Alias', 'Box']).ready).toBe(false)
    expect(await checkProject(toJSON(p), 'Alias', true)).toMatchObject({
      ok: false,
      variants: [{ status: 'blocked', bench: 'REVOKED' }],
    })
    expect(await harness(p)({ op: 'open' })).toMatchObject({
      released: false,
      benchBlocked: 'REVOKED',
    })
    await expect(
      send(p, { kind: 'vehicle', id: 'Next', variants: ['Base', 'Box'] }),
    ).rejects.toThrow('VEHICLE')
    expect(await manifest(await fromJSON(toJSON(p)), 'GT')).toEqual(before)
  })
})
