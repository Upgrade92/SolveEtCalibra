import { checkFiles } from './check-observations.mjs'

await checkFiles('./contracts/e8/pilot-handoff.ts', 'readHandoff', process.argv.slice(2), 1)
