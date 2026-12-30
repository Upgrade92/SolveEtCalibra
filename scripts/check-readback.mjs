import { checkFiles } from './check-observations.mjs'
await checkFiles('./contracts/e7/tool-readback.ts', 'readToolReadback', process.argv.slice(2), 7)
