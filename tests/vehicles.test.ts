import { describe, expect, it } from 'vitest'
import { head, tip, type Project } from '../src/core'
import { fromJSON, toJSON } from '../src/database'
import { send, source, write } from './fixture'
import { harness } from './readonly'
import { fleet, trio } from './fleet'
const next = { kind: 'vehicle', id: 'R2', baseline: 'R1', variants: trio } as const
const preview = (p: Project, variants: string[]) =>
  harness(p)({ op: 'vehiclePlan', v: 'Base', expected: tip(p), variants, baseline: 'R1' })
describe('vehicle composition', () => {
  it('uses the requested branch even if its release belongs to the source name', async () => {
    const p = await fromJSON(toJSON(await fleet()))
    const rows = await harness(p)({ op: 'vehicles', v: 'Base', expected: tip(p) })
    expect(rows[0]?.units).toContainEqual({ xcu: 'ECM', rev: head(p, 'Winter').hash, v: 'Winter' })
    expect(p.log.at(-1)?.cmd).not.toHaveProperty('baseline')
  })
  it.each([
    [['Winter', 'Box'], ['Brake'], [], []],
    [[...trio, 'Light'], [], ['Light'], []],
    [['Light', 'Winter', 'Box'], ['Brake'], ['Light'], []],
    [[...trio, 'Base'], [], [], ['ECM']],
    [[...trio, 'Box'], [], [], ['Box']],
  ])(
    'blocks mismatched composition %j before saving and in the engine',
    async (variants, missing, extra, duplicates) => {
      const p = await fleet()
      expect(await preview(p, variants)).toMatchObject({ ready: false, missing, extra, duplicates })
      await expect(send(p, { ...next, variants })).rejects.toThrow('VEHICLE')
      expect(Object.keys(p.vehicles)).toEqual(['R1'])
    },
  )
  it('binds the reference regardless of order, permits an independent line and fails closed on unknown references', async () => {
    const p = await fleet(),
      variants = ['Base', 'Brake', 'Box']
    expect(await preview(p, variants)).toMatchObject({
      ready: true,
      missing: [],
      extra: [],
      duplicates: [],
    })
    const q = await fromJSON(toJSON(await send(p, { ...next, variants })))
    expect(q.log.at(-1)?.cmd).toMatchObject({ baseline: 'R1' })
    expect(q.vehicles.R2).toEqual(p.vehicles.R1)
    await expect(send(p, { ...next, baseline: 'Unknown' })).rejects.toThrow('VEHICLE')
    await expect(send(p, { ...next, id: 'R1' })).rejects.toThrow('VEHICLE')
    await expect(send(p, next, 'admin')).rejects.toThrow('FORBIDDEN')
    expect(
      (await send(p, { kind: 'vehicle', id: 'Other', variants: ['Light', 'Box'] })).vehicles.Other,
    ).toBeDefined()
    await expect(preview(p, ['Missing'])).rejects.toThrow('VEHICLE')
  })
  it('shows findings, pending review and outstanding releases even when all slots are filled', async () => {
    let p = await fleet()
    p = await send(p, {
      kind: 'metadata',
      v: 'Winter',
      key: 'X',
      attributes: { RXSWIN: 'M1' },
      label: 'critical',
    })
    p = await write(p, { X: 252 }, 'pilot', 'Box')
    p = await send(p, { kind: 'create', v: 'Spare', xcu: 'Brake', source: source() })
    const result = await preview(p, ['Winter', 'Box', 'Spare'])
    expect(result.ready).toBe(false)
    expect(result.selected).toMatchObject([
      { variant: 'Winter', review: true },
      { variant: 'Box', flagged: 1 },
      { variant: 'Spare', missing: 2 },
    ])
    await expect(send(p, next)).rejects.toThrow('VEHICLE')
    const before = tip(p)
    p = await send(p, { kind: 'approve', v: 'Winter' }, 'authority')
    expect((await preview(p, trio)).selected[0]?.status).toBe('ready')
    await expect(
      harness(p)({ op: 'vehiclePlan', expected: before, v: 'Base', variants: trio }),
    ).rejects.toThrow('STALE')
  })
})
