import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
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
writeFileSync('dist/THIRD_PARTY_NOTICES.txt', notices.join('\n\n'))
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile() && x.name !== 'sw.js')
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
self.addEventListener('install', e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files))));
self.addEventListener('activate', e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cache)await caches.delete(key)
 await self.clients.claim()
})()));
self.addEventListener('fetch', e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const store=await caches.open(cache)
 const hit=await store.match(req.mode==='navigate'?'./index.html':req,{ignoreVary:true})
 return hit||fetch(req)
 })())
});
`,
)
