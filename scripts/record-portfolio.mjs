import { mkdir } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { build, preview } from 'vite'

// Capture the public example, never the active workbench or a user profile.
// Only the layout changes for the 1200 x 630 link preview.
const print = `
body { background:#0e2333 }
header { height:110px }
.brand { font-size:32px; letter-spacing:-1.3px; gap:12px }
.brand img { width:46px; height:46px }
header nav,.lang,.actions,.note,.stack { display:none }
.frame { width:1080px }
.showcase { gap:44px; padding:0; height:520px; grid-template-columns:1.26fr 1fr }
.showcase h1 { font-size:72px; line-height:1.06; margin:24px 0 }
.showcase .eyebrow { font-size:18px }
.showcase .lead { font-size:23px; line-height:1.4 }
.showcase .by { font-size:18px; margin:24px 0 0 }
.bench { padding:24px }
.case b { font-size:18px }
.result p { font-size:14px; line-height:1.4; min-height:0 }
`

await mkdir('public/share', { recursive: true })
await build({ logLevel: 'error' })
const server = await preview({
  base: '/SolveEtCalibra/',
  preview: { host: '127.0.0.1', port: 4191, strictPort: true },
})
try {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  })
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      javaScriptEnabled: false,
    })
    await page.route('**/assets/project-*.css', async (route) => {
      const response = await route.fetch()
      await route.fulfill({ response, body: (await response.text()) + print })
    })
    for (const lang of ['de', 'en']) {
      await page.goto(
        'http://127.0.0.1:4191/SolveEtCalibra/portfolio/' + (lang === 'en' ? 'en/' : ''),
      )
      await page.evaluate(() => document.fonts.ready)
      for (const selector of ['.brand', '.by', '.bench']) {
        const rect = await page.locator(selector).boundingBox()
        if (!rect || rect.y + rect.height > 630 || rect.x + rect.width > 1200)
          throw Error('Preview clipped ' + selector)
      }
      const path = `public/share/solve-et-calibra-${lang}.png`
      await page.screenshot({ path })
      console.log(path)
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
