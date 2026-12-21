import { it, expect } from 'vitest'
import { demo, audit } from '../src/reports'
import { inspect, head, replay } from '../src/core'
import { seed, send } from './fixture'
it('sample has a working editable baseline and a pending review', async () => {
  const p = await demo()
  expect(inspect(p, 'Basis').raw.IdleSpeed).toBe(800)
  expect(head(p, 'Basis').pending).toBe(true)
  expect(await replay(p.log)).toEqual(p)
})
it('audit includes hashes, prevents CSV formula and Markdown HTML injection', async () => {
  const p = await send(
    await seed(),
    { kind: 'write', v: 'Base', patch: { X: 9 } },
    'pilot',
    '=1+1 <img>',
  )
  const csv = audit(p, 'csv')
  expect(csv).toContain("'=1+1")
  expect(csv).toContain(head(p, 'Base').hash)
  expect(audit(p, 'md')).not.toContain('<img>')
  expect(JSON.parse(audit(p, 'audit')).events.at(-1).hash).toBe(head(p, 'Base').hash)
})
