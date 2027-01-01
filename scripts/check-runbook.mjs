import { checkFiles } from './check-observations.mjs'

await checkFiles('./contracts/e8/pilot-runbook.ts', 'readPilotRunbook', process.argv.slice(2), 1)
