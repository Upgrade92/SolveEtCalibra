import { checkFiles } from './check-observations.mjs'

const args = process.argv.slice(2)
const revoked = args[0] === '--after-revocation'
await checkFiles(
  './contracts/e7/change-trace.ts',
  revoked ? 'readAfterRevocation' : 'readChangeTrace',
  revoked ? args.slice(1) : args,
  1,
)
