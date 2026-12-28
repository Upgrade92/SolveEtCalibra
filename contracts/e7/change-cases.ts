import { changeSchema } from './change-trace'
import reference from '../../examples/e7/cold/trace.json'

type CaseName =
  | 'clean'
  | 'scope'
  | 'range'
  | 'point'
  | 'axes'
  | 'raw'
  | 'build'
  | 'later'
  | 'foreign'
  | 'missing'
  | 'bench'
  | 'fleet'
const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value, null, 2) + '\n')

export function changeCase(scenario: CaseName) {
  const doc = changeSchema.parse(reference)
  const target = doc.states[1]!.values
  const cells = doc.exchange.cells
  switch (scenario) {
    case 'scope':
      target.EgrLimit = 36
      break
    case 'range':
      target.IdleSpeed = 2201
      break
    case 'point':
      target['StartSpeed[1]'] = 1800
      break
    case 'axes':
      cells.find((c) => c.key === 'StartSpeed[0]')!.axes.reverse()
      break
    case 'raw':
      cells.find((c) => c.key === 'Mode')!.raw = 11
      break
    case 'build':
      doc.build.software = 'ECM-SW-8'
      break
    case 'later':
      doc.exchange.importVersion++
      break
    case 'foreign':
      doc.exchange.projectId = 'OrionOther'
      break
    case 'missing':
      cells[0]!.maturity = null
      break
    case 'bench':
      doc.reports[1]!.report.revision = doc.states[0]!.revision
      break
    case 'fleet':
      doc.plm.vehicles.pop()
      break
  }
  // Keep the published archive byte-for-byte, including its property order.
  return encode(scenario === 'clean' ? reference : doc)
}
