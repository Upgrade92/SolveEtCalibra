import demos from '../src/demos.json' with { type: 'json' }
import { episodes } from '../src/learning/episodes.ts'
import { checkLearning } from './check-learning.mjs'
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const packages = [
  'react',
  'react-dom',
  'scheduler',
  'sql.js',
  'zod',
  'lucide-react',
  'tailwindcss',
  '@fontsource-variable/inter',
  '@fontsource/ibm-plex-mono',
]
const notices = packages.map(
  (name) => name + '\n\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'),
)
copyFileSync(new URL('../LICENSE', import.meta.url), 'dist/LICENSE.txt')
writeFileSync('dist/THIRD_PARTY_NOTICES.txt', notices.join('\n\n'))
// Serve the same read-only interface document that the contract tests validate.
mkdirSync('dist/contracts/e6', { recursive: true })
copyFileSync(
  new URL('../contracts/e6/openapi.json', import.meta.url),
  'dist/contracts/e6/openapi.json',
)
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile() && x.name !== 'sw.js' && !x.name.endsWith('.webm'))
  .map((x) => x.parentPath.slice(5).replaceAll('\\', '/') + '/' + x.name)
  .map((x) => './' + x.replace(/^\//, ''))
  .sort()
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(readFileSync('dist/' + file))
const version = hash.digest('hex').slice(0, 20)
writeFileSync(
  'dist/sw.js',
  `
const prefix='SolveEtCalibra:'+self.registration.scope+':', cache=prefix+'${version}';
const files=${JSON.stringify(files)};
const older = async () => (await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==cache).reverse()
self.addEventListener('install', event => event.waitUntil((async () => {
  const store=await caches.open(cache)
  // Revalidate index.html as well as assets before switching versions.
  const requests=files.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'}))
  await store.addAll(requests)
  await self.skipWaiting()
})()))
self.addEventListener('activate', event => event.waitUntil((async () => {
  // Retain two prior builds for open tabs, including a previously waiting update.
  for(const key of (await older()).slice(2)) await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch', event => {
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)) return
  const path = new URL(req.url).pathname
  if(path.endsWith('.webm')) return
  event.respondWith((async () => {
    const store=await caches.open(cache)
    // Keep application query routes on the workbench, but serve static pages,
    // XML, images and verification files at their own URLs under the Pages prefix.
    const relative=path.slice(new URL(self.registration.scope).pathname.length)
    const target=relative.endsWith('/')||!relative ? relative+'index.html' : relative
    const navigation=req.mode==='navigate'
    const hit=await store.match(navigation?'./'+target:req,{ignoreVary:true})
    if(hit) return hit
    // Older bundles can still request their own versioned assets. Never serve old HTML.
    if(!navigation && req.url.startsWith(self.registration.scope+'assets/')){
      for(const key of (await older()).slice(0,2)){
        const asset=await caches.match(req,{cacheName:key,ignoreVary:true})
        if(asset) return asset
      }
    }
    return fetch(req)
  })())
})
`,
)

// Keep media out of the installation cache. Native video playback needs ranges.
mkdirSync('dist/demos', { recursive: true })
checkLearning()
for (const { file } of [...demos, ...episodes])
  copyFileSync(new URL('../docs/demos/' + file, import.meta.url), 'dist/demos/' + file)
