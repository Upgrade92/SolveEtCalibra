import { checkFiles } from './check-observations.mjs'
await checkFiles('./contracts/e7/alm-events.ts', 'readAlm', process.argv.slice(2), 1)
