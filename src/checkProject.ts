import { fromJSON } from './database'
import { tip } from './core'
import { summarize } from './overview'
import { check } from './image'

export { MAX_BYTES } from './database'
export async function checkProject(text: string, variant: string | undefined, released: boolean) {
  // Replay all events, including other branches and cross-variant dependencies.
  const p = await fromJSON(text)
  check(Object.keys(p.variants).length, 'EMPTY')
  check(variant === undefined || Object.hasOwn(p.variants, variant), 'UNKNOWN_VARIANT')
  const variants = summarize(p)
    .filter((row) => variant === undefined || row.variant === variant)
    .map(({ variant, xcu, head, status, review, total, missing, flagged }) => ({
      variant,
      xcu,
      head,
      status,
      review,
      total,
      missing,
      flagged,
      passed: released ? status === 'released' : status !== 'blocked',
    }))
  return {
    version: 1,
    ok: variants.every((row) => row.passed),
    head: tip(p),
    policy: released ? 'released' : 'ready',
    variants,
  }
}
