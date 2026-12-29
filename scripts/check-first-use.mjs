import { checkFiles } from './check-observations.mjs'

await checkFiles('./src/first-use/study.ts', 'readFirstUse', process.argv.slice(2), 1)
