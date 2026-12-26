import { seed, send, write, source } from './fixture'
export const trio = ['Winter', 'Box', 'Brake']
export async function fleet() {
  let p = await seed()
  for (const v of ['Box', 'Brake', 'Light']) {
    p = await send(p, { kind: 'create', xcu: v, v, source: source() })
    p = await write(p, { X: 1, Y: 2 }, 'pilot', v)
    p = await send(p, { kind: 'release', v })
  }
  p = await send(p, { kind: 'release', v: 'Base' })
  p = await send(p, { kind: 'branch', v: 'Base', id: 'Winter' })
  return send(p, { kind: 'vehicle', id: 'R1', variants: trio })
}
export async function changedFleet() {
  let p = await fleet()
  p = await send(p, {
    kind: 'metadata',
    v: 'Winter',
    key: 'X',
    label: 'critical',
    attributes: { 'Regulation Number': 'R83', rxswin: 'Example-1', internal: 'do not export' },
  })
  p = await write(p, { X: 7 }, 'pilot', 'Winter')
  p = await send(p, { kind: 'approve', v: 'Winter' }, 'authority')
  p = await send(p, { kind: 'release', v: 'Winter' })
  return send(p, { kind: 'vehicle', id: 'R2', baseline: 'R1', variants: trio })
}
