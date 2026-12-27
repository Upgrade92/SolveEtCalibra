import { empty, apply, type Command, type User } from './core'

// This project is constructed separately. Never branch the open workspace for a demo.
export async function seriesExample() {
  let p = empty()
  const event = async (cmd: Command, user: User = 'pilot') => {
    p = await apply(
      p,
      cmd,
      user,
      'Synthetic GT fleet',
      new Date(Date.UTC(2026, 0, 1, 8, 0, p.log.length)).toISOString(),
    )
  }
  const v = 'Reference',
    xcu = 'ECM_01'
  const source = `ASAP2_VERSION 1 71
/begin PROJECT GT ""
/begin MODULE ECM_01 ""
/begin RECORD_LAYOUT L FNC_VALUES 1 UWORD ROW_DIR DIRECT /end RECORD_LAYOUT
/begin CHARACTERISTIC IdleSpeed "Idle speed" VALUE 4096 L 0 NO_COMPU_METHOD 600 1200 PHYS_UNIT "rpm" /end CHARACTERISTIC
/end MODULE /end PROJECT`
  await event({ kind: 'rename', name: 'GT · 200' }, 'admin')
  await event({ kind: 'create', v, xcu, source })
  await event({ kind: 'write', v, patch: { IdleSpeed: 830 } })
  for (let i = 1; i <= 200; i++) {
    const id = 'GT_' + String(i).padStart(3, '0')
    await event({ kind: 'branch', v, id })
    const speed = [790, 800, 800, 810, 820, 860, 1100][i - 1]
    if (speed !== undefined) await event({ kind: 'write', v: id, patch: { IdleSpeed: speed } })
  }
  await event({ kind: 'write', v, patch: { IdleSpeed: 850 } })
  await event({ kind: 'capture', v, id: 'ColdStart', keys: ['IdleSpeed'] })
  await event(
    {
      kind: 'seriesRule',
      rule: {
        id: 'GT_Cold',
        version: 1,
        component: 'ColdStart',
        componentVersion: 1,
        scope: 'xcu',
        owner: 'Team GT',
        prefix: 'GT_',
        exceptions: {},
        key: 'IdleSpeed',
        unit: 'rpm',
        min: 800,
        max: 1150,
        until: '2099-12-31',
      },
    },
    'authority',
  )
  return p
}
