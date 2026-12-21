import { apply, empty, type Project, type Command, type User } from '../src/core'
import type { Raw } from '../src/formats'
export function source(x = 'X', y = 'Y', addr = 16, typ = 'UBYTE') {
  return `ASAP2_VERSION 1 71
/begin PROJECT Test "Synthetic"
/begin MODULE Unit ""
/begin MOD_COMMON "" BYTE_ORDER MSB_LAST /end MOD_COMMON
/begin RECORD_LAYOUT L FNC_VALUES 1 ${typ} ROW_DIR DIRECT /end RECORD_LAYOUT
/begin CHARACTERISTIC ${x} "Speed" VALUE ${addr} L 0 NO_COMPU_METHOD 0 250 /end CHARACTERISTIC
/begin CHARACTERISTIC ${y} "Offset" VALUE ${addr + 4} L 0 NO_COMPU_METHOD 0 250 /end CHARACTERISTIC
/begin FUNCTION Drive "" /begin DEF_CHARACTERISTIC ${x} /end DEF_CHARACTERISTIC /end FUNCTION
/end MODULE /end PROJECT`
}
const v = 'Base'
export const send = (p: Project, c: Command, user: User = 'pilot', note = 'Test') =>
  apply(p, c, user, note, '2026-01-01T00:00:00.000Z')
export const create = () => send(empty(), { kind: 'create', v, xcu: 'ECM', source: source() })
export const write = (p: Project, patch: Raw, user: User = 'pilot', target = v) =>
  send(p, { kind: 'write', v: target, patch }, user)
export const seed = async () => write(await create(), { X: 1, Y: 2 })
