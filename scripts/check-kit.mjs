import { checkFiles } from './check-observations.mjs'

await checkFiles('./contracts/e7/qualification-kit.ts', 'readKit', process.argv.slice(2), 1)
