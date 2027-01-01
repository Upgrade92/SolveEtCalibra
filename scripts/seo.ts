import type { Plugin } from 'vite'

export const site = 'https://upgrade92.github.io/SolveEtCalibra/'
const profile = 'https://github.com/Upgrade92'
const repository = profile + '/SolveEtCalibra'
const author = 'Christoph Zach'
const handle = 'Upgrade92'
const cv = 'https://upgrade92.github.io/CV/'
const title = 'SolveEtCalibra · Kalibrierdaten für Steuergeräte prüfen'
const description =
  'A2L-Kalibrierdaten im Browser vergleichen, Varianten bearbeiten und Änderungen bis zum Fahrzeug verfolgen. Lokale Open-Source-Werkstatt mit Beispieldaten.'

const image = site + 'share/solve-et-calibra.png'
const alt = 'SolveEtCalibra mit dem lokalen Beispielprojekt Orion GT.'

function escaped(s: string) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

// Static markup is also read by link preview clients that do not execute JavaScript.
export function metadata(verification?: string) {
  const tags = [
    `<title>${escaped(title)}</title>`,
    `<meta name="description" content="${escaped(description)}">`,
    `<meta name="author" content="${escaped(author)} · ${handle}">`,
    '<meta name="robots" content="index,follow,max-image-preview:large">',
    `<link rel="canonical" href="${site}">`,
    `<link rel="author" href="${cv}">`,
    '<meta property="og:site_name" content="SolveEtCalibra">',
    '<meta property="og:type" content="website">',
    `<meta property="og:locale" content="de_DE">`,
    `<meta property="og:title" content="${escaped(title)}">`,
    `<meta property="og:description" content="${escaped(description)}">`,
    `<meta property="og:url" content="${site}">`,
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${alt}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${escaped(title)}">`,
    `<meta name="twitter:description" content="${escaped(description)}">`,
    `<meta name="twitter:image" content="${image}">`,
    `<meta name="twitter:image:alt" content="${alt}">`,
  ]
  if (verification) {
    if (!/^[a-zA-Z0-9_-]{1,256}$/.test(verification))
      throw new Error('Expected only the Google verification content value')
    tags.push(`<meta name="google-site-verification" content="${verification}">`)
  }
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'SolveEtCalibra',
    url: site,
    description,
    image,
    inLanguage: ['de', 'en'],
    author: { '@type': 'Person', name: author, alternateName: handle, url: cv, sameAs: [profile] },
    license: repository + '/blob/main/LICENSE',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web browser',
  }
  tags.push(
    `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`,
  )
  return tags.join('\n  ')
}

export function sitemap() {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <url><loc>${site}</loc></url>`,
    '</urlset>',
    '',
  ].join('\n')
}

export function appSeo(): Plugin {
  return {
    name: 'solve-et-calibra-seo',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace('<!-- app:seo -->', () =>
          metadata(process.env.GOOGLE_SITE_VERIFICATION),
        )
      },
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() })
    },
  }
}
