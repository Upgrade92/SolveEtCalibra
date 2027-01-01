import { checkReadbackCorpus } from '../contracts/e7/readback-corpus'
import type { CorpusSelection } from './readback-corpus-files'

self.onmessage = async ({ data }: MessageEvent<CorpusSelection>) => {
  self.postMessage(await checkReadbackCorpus(data.pin, data.files))
}
