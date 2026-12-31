import { checkImageReadback, type ImageTrial } from '../contracts/e7/image-readback'

// Isolated from the workspace, its journal and its import tickets.
self.onmessage = async ({ data }: MessageEvent<ImageTrial>) => {
  self.postMessage(await checkImageReadback(data))
}
