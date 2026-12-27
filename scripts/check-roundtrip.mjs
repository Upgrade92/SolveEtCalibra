import { checkFiles } from './check-observations.mjs'
await checkFiles('./contracts/e7/exchange-roundtrip.ts', 'readRoundtrip', process.argv.slice(2), 2)
