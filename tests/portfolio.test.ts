import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { metadata, sitemap, portfolio, site, type Locale } from '../scripts/portfolio'
import { checkImageReadback } from '../contracts/e7/image-readback'

const project = 'https://upgrade92.github.io/SolveEtCalibra/'
const urls = [project, project + 'portfolio/', project + 'portfolio/en/']

describe('SEO.01 · public case study', () => {
  it('only lists canonical public documents under the exact Pages prefix', () => {
    expect(site).toBe(project)
    expect([...sitemap().matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual(urls)
    expect(sitemap().split('<urlset')[1]).not.toMatch(/\?|#|\.webm|example\.org|localhost/)
    const meta = metadata('app')
    expect(meta).toContain('rel="canonical" href="' + project + '"')
    expect(meta).not.toContain('google-site-verification')
    expect(meta).toContain('name="description"')
    expect(meta).toContain('property="og:image"')
  })
  it('a Google verification value is optional, restricted to the root and validated', () => {
    const token = 'Demo_Example-Token'
    expect(metadata('app', token)).toContain(
      'name="google-site-verification" content="' + token + '"',
    )
    expect(metadata('en', token)).not.toContain(token)
    expect(() => metadata('app', '" /><script>bad</script>')).toThrow()
  })
  it.each(['de', 'en'] as Locale[])(
    'publishes a complete %s page even without client rendering',
    (lang) => {
      const url = lang === 'de' ? urls[1] : urls[2]
      const head = metadata(lang),
        body = portfolio(lang)
      for (const [code, target] of [
        ['de', urls[1]],
        ['en', urls[2]],
        ['x-default', urls[2]],
      ])
        expect(head).toContain('hreflang="' + code + '" href="' + target + '"')
      expect(head).toContain('rel="canonical" href="' + url + '"')
      expect(head).toContain('property="og:url" content="' + url + '"')
      expect(head).toContain('name="twitter:card" content="summary_large_image"')
      const structured = JSON.parse(head.match(/application\/ld\+json">([^<]+)<\/script>/)![1]!)
      expect(structured).toMatchObject({
        '@type': 'SoftwareSourceCode',
        url,
        inLanguage: lang,
        codeRepository: 'https://github.com/Upgrade92/SolveEtCalibra',
        programmingLanguage: 'TypeScript',
      })
      expect(body).toContain('https://github.com/Upgrade92')
      expect(structured.author).toMatchObject({
        name: 'Christoph Zach',
        alternateName: 'Upgrade92',
        url: 'https://upgrade92.github.io/CV/',
        sameAs: ['https://github.com/Upgrade92'],
      })
      expect(head).toContain('name="author" content="Christoph Zach · Upgrade92"')
      expect(body).toContain('href="https://upgrade92.github.io/CV/">Christoph Zach')
      expect(body).toContain('tests/change-trace.test.ts')
      expect(body).toContain('sample=point')
      expect(body).toContain('tests/image-readback.test.ts')
      expect(body).toContain('scripts/check-image-readback.py')
      expect(body).toContain('CR-291')
      expect(body).not.toContain('<script')
    },
  )
  it('the published comparison is reproducible with the real checker on both public fixtures', async () => {
    const file = (path: string) => new File([readFileSync(path)], path.split('/').pop()!)
    const fixture = (path: string) => file('examples/e7/image-readback/' + path)
    const source = (ext: string) => file('examples/partial-image/orion.' + ext)
    for (const [prefix, checked, rpm] of [
      ['', 14, 1500],
      ['shift.', 13, 2000],
    ] as const) {
      const capture = fixture(prefix + 'capture.json')
      const row = JSON.parse(await capture.text()).values.find(
        (c: { key: string }) => c.key === 'Torque[4]',
      )
      expect(row).toMatchObject({
        physical: '300',
        unit: 'Nm',
        address: 65544,
        axes: [{ value: String(rpm) }, { value: '30' }],
      })
      const r = await checkImageReadback({
        pin: fixture('plan.sha256'),
        plan: fixture('plan.json'),
        a2l: source('a2l'),
        map: source('bin.map.json'),
        image: source('bin'),
        receipt: fixture(prefix + 'receipt.json'),
        capture,
      })
      expect(r).toMatchObject({ total: 14, checked, ok: !prefix, fieldAcceptance: 'open' })
      for (const lang of ['de', 'en'] as const) {
        const html = portfolio(lang)
        expect(html).toContain(checked + ' / 14')
        expect(html).toContain(rpm + ' rpm')
      }
    }
  })
})
