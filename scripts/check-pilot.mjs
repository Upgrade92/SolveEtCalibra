import { checkFiles } from './check-observations.mjs'

await checkFiles('./contracts/e7/pilot-review.ts', 'readPilot', process.argv.slice(2), 2)
