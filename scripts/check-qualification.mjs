import { checkFiles } from './check-observations.mjs'

const args = process.argv.slice(2)
const revoked = args[0] === '--after-revocation'
await checkFiles(
  './contracts/e7/qualification-evidence.ts',
  revoked ? 'readAfterRevocation' : 'readEvidence',
  revoked ? args.slice(1) : args,
  1,
)
