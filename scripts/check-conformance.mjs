import { checkFiles } from './check-observations.mjs'
const args = process.argv.slice(2)
if (args[0] === '--recovery')
  await checkFiles('./contracts/e6/recovery.ts', 'readRecovery', args.slice(1), 2)
else await checkFiles('./contracts/e6/conformance.ts', 'readSequence', args, 1)
