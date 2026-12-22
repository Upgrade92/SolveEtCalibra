import { createSession } from '../src/session'
import type { Project } from '../src/core'
import type { Request, Replies } from '../src/protocol'
export function harness(p: Project) {
  const run = createSession(p, {
    storage: 'test',
    save: async () => {
      throw Error('READ_ONLY')
    },
    load: async () => p,
    encode: () => new Uint8Array(),
  })
  return <R extends Request>(r: R) => run(r) as Promise<Replies[R['op']]>
}
