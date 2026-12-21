import { merge } from './core'
import type { Raw } from './formats'
self.onmessage = (e: MessageEvent<[Raw, Raw, Raw]>) => self.postMessage(merge(...e.data))
