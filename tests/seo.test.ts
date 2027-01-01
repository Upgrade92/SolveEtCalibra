import { describe, expect, it } from 'vitest'
import { metadata, sitemap } from '../scripts/seo'

const app = 'https://upgrade92.github.io/SolveEtCalibra/'

describe('SEO.01 · SolveEtCalibra', () => {
  it('only lists the canonical app URL in the sitemap', () => {
    const xml = sitemap()
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual([app])
    expect(xml.match(/<url>/g)).toHaveLength(1)
  })

  it('identifies the app for crawlers without alternate documents', () => {
    const html = metadata()
    expect(html).toContain('<title>SolveEtCalibra · Kalibrierdaten für Steuergeräte prüfen</title>')
    expect(html).toContain('name="description" content="A2L-Kalibrierdaten')
    expect(html).toContain('name="robots" content="index,follow,max-image-preview:large"')
    expect(html).toContain('rel="canonical" href="' + app + '"')
    expect(html).not.toMatch(/hreflang|portfolio\//i)
  })

  it('uses the same app URL and screenshot for sharing', () => {
    const html = metadata()
    const preview = app + 'share/solve-et-calibra.png'
    expect(html).toContain('property="og:url" content="' + app + '"')
    expect(html).toContain('property="og:image" content="' + preview + '"')
    expect(html).toContain('name="twitter:image" content="' + preview + '"')
    expect(html).toContain('name="twitter:card" content="summary_large_image"')
  })

  it('describes one bilingual web application and its author in JSON-LD', () => {
    const head = metadata()
    const data = JSON.parse(head.match(/application\/ld\+json">([^<]+)<\/script>/)![1]!)
    expect(data).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'SolveEtCalibra',
      url: app,
      inLanguage: ['de', 'en'],
      author: {
        '@type': 'Person',
        name: 'Christoph Zach',
        alternateName: 'Upgrade92',
        url: 'https://upgrade92.github.io/CV/',
        sameAs: ['https://github.com/Upgrade92'],
      },
    })
    expect(head).toContain('name="author" content="Christoph Zach · Upgrade92"')
  })

  it('only emits a valid Google verification value when explicitly configured', () => {
    expect(metadata()).not.toContain('google-site-verification')
    expect(metadata('')).not.toContain('google-site-verification')
    expect(metadata('Demo_Example-Token')).toContain(
      'name="google-site-verification" content="Demo_Example-Token"',
    )
    expect(() => metadata('" /><script>bad</script>')).toThrow()
    expect(() => metadata('a'.repeat(257))).toThrow()
  })
})
