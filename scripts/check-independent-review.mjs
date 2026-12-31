import { checkFiles } from './check-observations.mjs'
await checkFiles(
  './contracts/e7/independent-review.ts',
  'readIndependentReview',
  process.argv.slice(2),
  8,
)
