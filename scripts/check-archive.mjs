import { checkFiles } from './check-observations.mjs'

const paths = process.argv.slice(2)
await checkFiles(
  './contracts/e8/pilot-archive.ts',
  'readPilotArchive',
  paths,
  paths.length === 2 ? 2 : 1,
)
