import { checkFiles } from './check-observations.mjs'
const args = process.argv.slice(2)
await checkFiles(
  './contracts/e7/evidence-package.ts',
  'readEvidencePackage',
  args,
  args.length === 2 ? 2 : 4,
)
