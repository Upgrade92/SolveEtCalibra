import type { SqlJsStatic, Database } from 'sql.js'
import { canonical, replay, roles, tip, validateInput, type Project, type Event } from './core'
import { check } from './image'
import ddl from './schema.sql?raw'
import legacy from './schema-v1.sql?raw'

export const MAX_BYTES = 64 * 1024 * 1024
export const toJSON = (p: Project) => canonical({ version: 1, events: p.log, head: tip(p) })
export async function fromJSON(text: string) {
  check(text.length <= MAX_BYTES, 'SIZE')
  const payload = JSON.parse(text)
  validateInput(payload)
  check(payload?.version === 1 && Object.keys(payload).length === 3, 'VALIDATION')
  const p = await replay(payload.events)
  check(tip(p) === payload.head, 'HASH')
  return p
}
export function toDB(SQL: SqlJsStatic, p: Project) {
  const db = new SQL.Database()
  try {
    // Preserve the canonical v1 byte layout until a rejection needs the extended index.
    db.run(p.rejections ? ddl : legacy)
    db.run('BEGIN; PRAGMA defer_foreign_keys=ON;')
    for (const [id, role] of Object.entries(roles))
      db.run('INSERT INTO actor VALUES (?,?)', [id, role])
    for (const [i, e] of p.log.entries())
      db.run('INSERT INTO journal VALUES (?,?,?,?,?)', [
        i + 1,
        e.hash,
        e.user,
        canonical(e),
        Number(e.warning),
      ])
    for (const [v, a] of Object.entries(p.variants))
      db.run('INSERT INTO variant VALUES (?,?,?)', [v, a.xcu, a.base])
    const patch = db.prepare('INSERT INTO patch VALUES (?,?,?)')
    for (const r of Object.values(p.revs)) {
      db.run('INSERT INTO revision VALUES (?,?,?,?)', [r.hash, r.v, r.parent, r.schema])
      for (const k of Object.keys(r.patch).sort()) patch.run([r.hash, k, r.patch[k]!])
    }
    patch.free()
    for (const e of p.log) {
      if (e.cmd.kind === 'approve' || e.cmd.kind === 'reject' || e.cmd.kind === 'release')
        db.run('INSERT INTO decision VALUES (?,?,?)', [e.hash, e.parent, e.cmd.kind])
      if (e.cmd.kind === 'vehicle') {
        db.run('INSERT INTO vehicle VALUES (?,?)', [e.cmd.id, e.hash])
        for (const [k, h] of Object.entries(p.vehicles[e.cmd.id]!))
          db.run('INSERT INTO member VALUES (?,?,?)', [e.cmd.id, k, h])
      }
    }
    db.run('COMMIT')
    const bytes = db.export()
    check(bytes.length <= MAX_BYTES, 'SIZE')
    return bytes
  } finally {
    db.close()
  }
}
const definition = (db: Database) =>
  canonical(db.exec('SELECT type,name,tbl_name,sql FROM sqlite_schema ORDER BY name,type'))
export async function fromDB(SQL: SqlJsStatic, bytes: Uint8Array) {
  check(
    bytes.length <= MAX_BYTES &&
      new TextDecoder().decode(bytes.slice(0, 16)) === 'SQLite format 3\0',
    'FORMAT',
  )
  const db = new SQL.Database(bytes),
    standard = new SQL.Database()
  const events: Event[] = []
  try {
    db.run('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON;')
    const version = db.exec('PRAGMA user_version')[0]?.values[0]?.[0]
    check(version === 1 || version === 2, 'SCHEMA')
    standard.run(version === 1 ? legacy : ddl)
    check(definition(db) === definition(standard), 'SCHEMA')
    check(db.exec('PRAGMA quick_check(1)')[0]?.values[0]?.[0] === 'ok', 'FORMAT')
    const rows = db.prepare('SELECT body FROM journal ORDER BY seq LIMIT 50001')
    while (rows.step()) {
      const body = rows.get()[0]
      check(typeof body === 'string', 'FORMAT')
      events.push(JSON.parse(body) as Event)
    }
    rows.free()
  } finally {
    db.close()
    standard.close()
  }
  const p = await replay(events)
  // The format is our canonical SQLite export. Never persist an imported DB directly.
  const clean = toDB(SQL, p)
  check(clean.length === bytes.length && clean.every((byte, i) => bytes[i] === byte), 'HASH')
  return p
}
