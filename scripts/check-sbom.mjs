import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import init from 'sql.js'
const name = 'sbom.cdx.json'
const bom = JSON.parse(readFileSync(name, 'utf8'))
if (bom.bomFormat !== 'CycloneDX' || !Array.isArray(bom.components))
  throw Error('CycloneDX missing')
const sql = bom.components.find((x) => x.name === 'sql.js')
const link = bom.dependencies.find((x) => x.ref === sql?.['bom-ref'])
if (!sql || !link) throw Error('sql.js missing')
const SQL = await init()
const db = new SQL.Database()
const version = db.exec('SELECT sqlite_version()')[0].values[0][0]
db.close()
const ref = 'sqlite@' + version
const wasm = readFileSync('node_modules/sql.js/dist/sql-wasm-browser.wasm')
const digest = createHash('sha256').update(wasm).digest('hex')
sql.properties ??= []
sql.properties.push({ name: 'SolveEtCalibra:sql-wasm-browser.wasm:sha256', value: digest })
bom.components.push({
  'bom-ref': ref,
  type: 'library',
  name: 'sqlite',
  version,
  scope: 'required',
  purl: 'pkg:generic/sqlite@' + version,
})
link.dependsOn.push(ref)
bom.dependencies.push({ ref, dependsOn: [] })
writeFileSync(name, JSON.stringify(bom, null, 2) + '\n')
console.log(
  'CycloneDX',
  bom.specVersion,
  bom.components.length,
  'components including SQLite',
  version,
)
