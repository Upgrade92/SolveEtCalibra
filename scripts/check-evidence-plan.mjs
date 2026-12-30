import { checkFiles } from './check-observations.mjs'
await checkFiles('./contracts/e7/evidence-plan.ts', 'readEvidencePlan', process.argv.slice(2), 3)
