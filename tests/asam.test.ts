import { it, expect } from 'vitest'
import { moduleNames, selectModule, parseA2L, serializeA2L, physical } from '../src/formats'
import { source } from './fixture'
const project = source().replace(
  '/end PROJECT',
  `
/* /begin MODULE fake "" /end MODULE */
/begin MODULE Box "Gearbox"
/begin MOD_PAR "Info"
 VERSION "2.0"
 EPK "ECU-ID"
 ADDR_EPK 0x1234
 SYSTEM_CONSTANT "WHEELS" "4"
 /begin MEMORY_SEGMENT ROM "Flash" DATA FLASH INTERN 0x10 0x40 -1 -1 -1 -1 -1 /end MEMORY_SEGMENT
/end MOD_PAR
/begin RECORD_LAYOUT U FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT
/begin COMPU_METHOD Unit "Test" LINEAR "%4.1" "rpm" COEFFS_LINEAR 2 0 /end COMPU_METHOD
/begin CHARACTERISTIC X "Other" VALUE 16 U 0 Unit 0 510 /end CHARACTERISTIC
/end MODULE
/end PROJECT`,
)
it('multiple modules cannot implicitly share address or parameter spaces', () => {
  expect(moduleNames(project)).toEqual(['Unit', 'Box'])
  expect(() => parseA2L(project)).toThrow('SCHEMA')
  expect(() => selectModule(project, 'Missing')).toThrow()
  expect(() => moduleNames(project.replace('MODULE Box', 'MODULE Unit'))).toThrow()
  const s = parseA2L(selectModule(project, 'Box'))
  expect(Object.keys(s.params)).toEqual(['X'])
  expect(physical(s.params.X!, 3)).toBe(6)
  expect(s.info).toMatchObject({
    epk: 'ECU-ID',
    addresses: [4660],
    constants: [['WHEELS', '4']],
    segments: [{ name: 'ROM', start: 16, length: 64 }],
  })
  expect(s.version).toBe('2.0')
  expect(serializeA2L(s)).toContain('/* /begin MODULE fake')
})
it('A2L serializer can rewrite validated fields while retaining comments and nested blocks', () => {
  const s = parseA2L(selectModule(project, 'Box'))
  const text = serializeA2L(s, [
    { tag: 'CHARACTERISTIC', name: 'X', index: 3, value: 20 },
    { tag: 'MOD_PAR', index: 2, value: '3.0' },
    { tag: 'COMPU_METHOD', name: 'Unit', index: 6, value: 3 },
    { tag: 'RECORD_LAYOUT', name: 'U', index: 3, value: 'UWORD' },
  ])
  const updated = parseA2L(text)
  expect(updated.version).toBe('3.0')
  expect(updated.params.X).toMatchObject({ addr: 20, type: 'UWORD' })
  expect(physical(updated.params.X!, 2)).toBe(6)
  expect(text).toContain('/* /begin MODULE fake')
  expect(text).toContain('MEMORY_SEGMENT ROM "Flash"')
  expect(() =>
    serializeA2L(s, [{ tag: 'CHARACTERISTIC', name: 'X', index: 3, value: '5 /end MODULE' }]),
  ).toThrow()
})
it('single module selection is lossless and axis point changes preserve unrelated data', () => {
  const single = source().replace(
    '/end MODULE',
    `
 /begin RECORD_LAYOUT Axis AXIS_PTS_X 1 UWORD INDEX_INCR DIRECT /end RECORD_LAYOUT
 /begin AXIS_PTS RPM "n" 0x30 Speed Axis 0 NO_COMPU_METHOD 3 0 65535 /end AXIS_PTS
 /end MODULE`,
  )
  expect(selectModule(single, 'Unit')).toBe(single)
  const edited = serializeA2L(parseA2L(single), [
    { tag: 'AXIS_PTS', name: 'RPM', index: 2, value: 64 },
  ])
  expect(edited).toBe(single.replace('0x30', '64'))
})
