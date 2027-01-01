import type { Plugin } from 'vite'
import { relative } from 'node:path'

export type Locale = 'de' | 'en'
type Document = Locale | 'app'
export const site = 'https://upgrade92.github.io/SolveEtCalibra/'
const urls = { app: site, de: site + 'portfolio/', en: site + 'portfolio/en/' }
const profile = 'https://github.com/Upgrade92'
const repository = profile + '/SolveEtCalibra'
const author = 'Christoph Zach'
const handle = 'Upgrade92'
const cv = 'https://upgrade92.github.io/CV/'
const edition = 'b401b182ab580cdfa4afb7f78d699a62bed4e190'
const proof = repository + '/blob/' + edition + '/'
const language = { de: 'de_DE', en: 'en_US' }

const pages = {
  app: {
    title: 'SolveEtCalibra · Kalibrierdaten für Steuergeräte prüfen',
    description:
      'A2L-Kalibrierdaten im Browser vergleichen, Varianten bearbeiten und Änderungen bis zum Fahrzeug verfolgen. Lokale Open-Source-Werkstatt mit Beispieldaten.',
  },
  de: {
    title: 'SolveEtCalibra – KI-gestützte Entwicklung | ' + author,
    description:
      author +
      ' zeigt, wie er KI-Agenten für Softwareentwicklung und Testautomatisierung einsetzt. Interaktiver Automotive-Prüffall mit TypeScript, Python und Playwright.',
  },
  en: {
    title: 'SolveEtCalibra – AI-assisted engineering | ' + author,
    description:
      author +
      ' demonstrates AI agent workflows and test automation with an interactive automotive calibration example built with TypeScript, Python and Playwright.',
  },
}
function escaped(s: string) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

// Static markup is also read by link preview clients that do not execute JavaScript.
export function metadata(doc: Document, verification?: string) {
  const lang = doc === 'en' ? 'en' : 'de'
  const { title, description } = pages[doc]
  const url = urls[doc]
  const image = site + 'share/solve-et-calibra-' + lang + '.png'
  const alt =
    lang === 'de'
      ? 'SolveEtCalibra prüft 300 Nm bei 1500 und 2000 rpm.'
      : 'SolveEtCalibra compares 300 Nm at 1500 and 2000 rpm.'
  const tags = [
    `<title>${escaped(title)}</title>`,
    `<meta name="description" content="${escaped(description)}">`,
    `<meta name="author" content="${escaped(author)} · ${handle}">`,
    '<meta name="robots" content="index,follow,max-image-preview:large">',
    `<link rel="canonical" href="${url}">`,
    `<link rel="author" href="${cv}">`,
    '<meta property="og:site_name" content="SolveEtCalibra">',
    '<meta property="og:type" content="website">',
    `<meta property="og:locale" content="${language[lang]}">`,
    `<meta property="og:title" content="${escaped(title)}">`,
    `<meta property="og:description" content="${escaped(description)}">`,
    `<meta property="og:url" content="${url}">`,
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
  if (doc === 'app' && verification) {
    if (!/^[a-zA-Z0-9_-]{1,256}$/.test(verification))
      throw new Error('Expected only the Google verification content value')
    tags.push(`<meta name="google-site-verification" content="${verification}">`)
  }
  if (doc !== 'app') {
    for (const [code, href] of Object.entries({ de: urls.de, en: urls.en, 'x-default': urls.en }))
      tags.push(`<link rel="alternate" hreflang="${code}" href="${href}">`)
    tags.push(
      `<meta property="og:locale:alternate" content="${language[lang === 'de' ? 'en' : 'de']}">`,
    )
  }
  const schema = {
    '@context': 'https://schema.org',
    '@type': doc === 'app' ? 'WebApplication' : 'SoftwareSourceCode',
    name: 'SolveEtCalibra',
    url,
    description,
    image,
    inLanguage: doc === 'app' ? ['de', 'en'] : doc,
    author: { '@type': 'Person', name: author, alternateName: handle, url: cv, sameAs: [profile] },
    license: repository + '/blob/main/LICENSE',
    ...(doc === 'app'
      ? { applicationCategory: 'DeveloperApplication', operatingSystem: 'Web browser' }
      : {
          codeRepository: repository,
          programmingLanguage: 'TypeScript',
          runtimePlatform: 'Web browser',
        }),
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
    ...Object.values(urls).map((url) => `  <url><loc>${url}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n')
}

export function projectPages(): Plugin {
  const documents = new Map<string, Document>([
    ['index.html', 'app'],
    ['portfolio/index.html', 'de'],
    ['portfolio/en/index.html', 'en'],
  ])
  return {
    name: 'solve-et-calibra-public-pages',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const doc = documents.get(relative(process.cwd(), ctx.filename).replaceAll('\\', '/'))
        if (!doc) return html
        return html
          .replace('<!-- project:head -->', () =>
            metadata(doc, process.env.GOOGLE_SITE_VERIFICATION),
          )
          .replace('<!-- project:case -->', () => (doc === 'app' ? '' : portfolio(doc)))
      },
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() })
    },
  }
}

const copy = {
  de: {
    skip: 'Zum Beispiel',
    about: 'Mein Beitrag',
    proof: 'Nachweise',
    nav: 'Projektnavigation',
    section: 'KI-gestützte Softwareentwicklung',
    h1: 'Zweimal 300 Nm.',
    emphasis: 'Ein Fehler.',
    intro:
      'Ich entwickle mit KI eine Prüfwerkstatt für Steuergeräte. Sie erkennt, wenn der richtige Drehmomentwert zur falschen Drehzahl gehört.',
    open: 'Live-Demo starten',
    example: 'Den Fehler verstehen',
    root: 'Werkstatt öffnen',
    hint: 'Synthetische Daten · Ohne Anmeldung',
    author: 'Ein Projekt von',
    cv: 'Lebenslauf',
    label: 'Kennfeld in Nm',
    fixture: 'Prüffall',
    point: 'Drehzahl der Rücklesung wählen',
    cells: 'Zellen',
    stop: 'Abgleich gestoppt',
    ok: 'Werte stimmen überein',
    target:
      'Im Kennfeld stehen 300 Nm bei 1500 rpm und 30 °C. Die Rücklesung meldet denselben Wert bei 2000 rpm.',
    match:
      'Die Rücklesung passt zur Vorgabe von 1500 rpm und 30 °C. Alle 14 Zellen stimmen überein.',
    craft: 'AI Engineering · Testautomatisierung',
    approach: 'Wie ich KI-Agenten steuere und Ergebnisse prüfe',
    steps: [
      [
        'Das Problem eingrenzen',
        'Mein Ziel war, eine Änderung vom Auftrag bis zum Fahrzeug unabhängig prüfen zu können. Beim Drehmoment heißt das, dass auch Adresse, Drehzahl und Temperatur stimmen müssen.',
      ],
      [
        'Einen Fehler gezielt einbauen',
        'Mit KI habe ich einen gültigen Datensatz gezielt verändert. Nur die Drehzahl weicht ab. Die Prüfsummen sind neu berechnet. Jetzt muss der Test den falschen Betriebspunkt erkennen.',
      ],
      [
        'Das Ergebnis gegenprüfen',
        'Zur Kontrolle liest ein separates Python-Skript die 48 Byte der Beispieldatei ohne den TypeScript-Parser. Playwright prüft zusätzlich die Bedienung, die Offline-Funktion und den Sprachwechsel.',
      ],
    ],
    scope:
      'Ich lege die Anwendungsfälle, Prioritäten und Abnahmekriterien fest. KI-Agenten unterstützen mich bei Entwurf, Programmierung, Tests und Dokumentation. Die Werkstatt selbst prüft lokal nach festen Regeln.',
    evidence: 'Im Repository nachprüfen',
    baseline: 'Stand E7.1b',
    checks: 'Automatisierte Tests',
    browsers: 'Browserabläufe',
    tests: 'Gegenproben in TypeScript',
    python: 'Zweiter Leser in Python',
    run: 'Geprüfter Build',
    sources: 'Quellcode ansehen',
    more: 'Mein Auftrag an den KI-Agenten · CR-291',
    traceTest: 'Abnahmekriterien im Testcode',
    other: 'Welche Fahrzeuge betrifft der Widerruf?',
    follow:
      'Meine Vorgabe für CR-291 war präzise. Nach dem Widerruf von BENCH-02 müssen B und C erneut geprüft werden. A bleibt ausgenommen und die damalige Entscheidung muss rekonstruierbar bleiben.',
    tour: 'Änderung verfolgen',
    limits:
      'Die Beispiele verwenden synthetische Daten. Der Praxistest mit INCA oder CANape und eine Freigabe für den Serieneinsatz stehen aus.',
    lang: 'Sprache',
    profile: 'GitHub-Profil',
    license: 'Lizenz',
    notices: 'Drittanbieter',
  },
  en: {
    skip: 'Skip to example',
    about: 'My contribution',
    proof: 'Evidence',
    nav: 'Project navigation',
    section: 'AI-assisted software engineering',
    h1: '300 Nm twice.',
    emphasis: 'One error.',
    intro:
      'I use AI to build a calibration workbench for automotive control units. It spots when the right torque value belongs to the wrong engine speed.',
    open: 'Try the live demo',
    example: 'Explore the error',
    root: 'Open workbench',
    hint: 'Synthetic data · No sign-in',
    author: 'A project by',
    cv: 'View CV',
    label: 'Torque map in Nm',
    fixture: 'Test case',
    point: 'Select the engine speed in the readback',
    cells: 'cells',
    stop: 'Comparison stopped',
    ok: 'All values match',
    target:
      'The map specifies 300 Nm at 1500 rpm and 30 °C. The readback reports the same value at 2000 rpm.',
    match: 'The readback matches the reference point at 1500 rpm and 30 °C. All 14 cells match.',
    craft: 'AI engineering · Test automation',
    approach: 'How I direct AI agents and verify their work',
    steps: [
      [
        'Define the problem',
        'My goal was to trace a change from the original request to the vehicle and verify it independently. For a torque value, the address, engine speed and temperature must all match.',
      ],
      [
        'Isolate one fault',
        'I used AI to build a counterexample. Starting from a valid case, only the reported engine speed changes. The checksums still match. This tests whether the software catches the engineering error.',
      ],
      [
        'Verify the result',
        'A separate Python script reads the 48 bytes of the sample file without the TypeScript parser. Playwright tests the user interface, offline operation and language switching.',
      ],
    ],
    scope:
      'I define the use cases, priorities and acceptance criteria. AI agents help me design, implement, test and document the software. The workbench itself runs deterministic checks locally.',
    evidence: 'Verify it in the repository',
    baseline: 'Build E7.1b',
    checks: 'Automated tests',
    browsers: 'Browser tests',
    tests: 'TypeScript test cases',
    python: 'Second reader in Python',
    run: 'Verified build',
    sources: 'View source code',
    more: 'My brief to the AI agent · CR-291',
    traceTest: 'Acceptance criteria in the tests',
    other: 'Which vehicles need a new review?',
    follow:
      'For CR-291 I set a precise requirement. Withdrawing BENCH-02 must trigger a new review for vehicles B and C, leave A unaffected and preserve the original decision for later inspection.',
    tour: 'Trace the change',
    limits:
      'The examples use synthetic data. Validation with INCA or CANape and approval for production use are pending.',
    lang: 'Language',
    profile: 'GitHub profile',
    license: 'License',
    notices: 'Third-party notices',
  },
}

const arrow =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>'

export function portfolio(lang: Locale) {
  const t = copy[lang]
  const root = lang === 'de' ? '../' : '../../'
  const app = root + '?lang=' + lang
  const toDemo = app + '&amp;contract=e7&amp;imageReadback=1'
  const attribution = `<a href="${cv}">${escaped(author)}</a> · <a href="${profile}">${handle}</a>`
  const langLink = (code: Locale) =>
    `<a lang="${code}" hreflang="${code}" href="${code === 'de' ? root + 'portfolio/' : root + 'portfolio/en/'}" ${code === lang ? 'aria-current="page"' : ''}>${code.toUpperCase()}</a>`
  return `<a class="skip" href="#demo">${t.skip}</a>
  <div class="top">
    <header class="frame">
      <a class="brand" href="${app}"><img width="34" height="34" alt="" src="/src/mark.svg">SolveEtCalibra</a>
      <nav aria-label="${t.nav}"><a href="#work">${t.about}</a><a href="#proof">${t.proof}</a></nav>
      <div class="lang" role="group" aria-label="${t.lang}">${langLink('de')}${langLink('en')}</div>
    </header>
  </div>
  <main>
    <div class="hero" id="demo">
      <div class="frame showcase">
        <section>
          <div class="eyebrow"><span class="bar"></span>${t.section}</div>
          <h1>${t.h1}<br><span>${t.emphasis}</span></h1>
          <p class="lead">${t.intro}</p>
          <div class="actions">
            <a class="cta bad" href="${toDemo}&amp;sample=point">${t.open}${arrow}</a>
            <a class="cta good" href="${toDemo}">${t.open}${arrow}</a>
            <a class="more" href="#work">${t.about}${arrow}</a>
          </div>
          <p class="note">${t.hint}</p>
          <p class="by">${t.author} ${attribution}<a class="cv" href="${cv}">${t.cv}${arrow}</a></p>
        </section>
        <section class="bench" aria-label="${t.example}">
          <div class="case"><b>${t.fixture} IR-42</b><span>ECM_01 · Torque[4]</span></div>
          <table>
            <caption>${t.label}</caption>
            <thead><tr><th scope="col">°C / rpm</th><th scope="col">1000</th><th scope="col">1500</th><th scope="col">2000</th></tr></thead>
            <tbody><tr><th scope="row">−20</th><td>10</td><td>20</td><td>30</td></tr>
            <tr><th scope="row">30</th><td>40</td><td class="reference">300</td><td class="shift">60</td></tr></tbody>
          </table>
          <fieldset>
            <legend>${t.point}</legend>
            <label><input type="radio" name="rpm" value="1500">1500 rpm</label>
            <label><input type="radio" name="rpm" value="2000" checked>2000 rpm</label>
          </fieldset>
          <div class="result" aria-live="polite">
            <div class="bad"><div><strong>${t.stop}</strong><b>13 / 14 ${t.cells}</b></div><p>${t.target}</p></div>
            <div class="good"><div><strong>${t.ok}</strong><b>14 / 14 ${t.cells}</b></div><p>${t.match}</p></div>
          </div>
        </section>
      </div>
    </div>
    <div class="stack"><div class="frame"><span>TypeScript</span><span>React</span><span>SQLite WASM</span><span>Python</span><span>Playwright</span><span>GitHub Actions</span></div></div>
    <section class="frame work" id="work">
      <div class="eyebrow">${t.craft}</div>
      <h2>${t.approach}</h2>
      <ol>${t.steps.map(([title, text], i) => `<li><span aria-hidden="true">0${i + 1}</span><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol>
      <p class="scope">${t.scope}</p>
    </section>
    <section class="frame evidence" id="proof">
      <div><div class="eyebrow">${t.baseline}</div><h2>${t.evidence}</h2>
        <dl><div><dt>${t.checks}</dt><dd>${lang === 'de' ? '1.223' : '1,223'}</dd></div><div><dt>${t.browsers}</dt><dd>199</dd></div></dl>
      </div>
      <div class="links">
        <a href="${proof}tests/image-readback.test.ts">${t.tests}${arrow}</a>
        <a href="${proof}scripts/check-image-readback.py">${t.python}${arrow}</a>
        <a href="${repository}/actions/runs/52963937595">${t.run} #55${arrow}</a>
        <a href="${repository}">${t.sources}${arrow}</a>
      </div>
    </section>
    <section class="frame next"><div><div class="eyebrow">${t.more}</div><h2>${t.other}</h2><p>${t.follow}</p>
      <a class="trace-test" href="${proof}tests/change-trace.test.ts">${t.traceTest}${arrow}</a></div>
      <a class="cta" href="${app}&amp;guide=CR-291">${t.tour}${arrow}</a>
    </section>
    <p class="frame bounds">${t.limits}</p>
  </main>
  <footer><div class="frame"><a class="identity" href="${cv}">${escaped(author)} · ${t.cv}</a>
    <a href="${profile}">${handle} · ${t.profile}</a>
    <a href="${app}">${t.root}</a>
    <a href="${root}LICENSE.txt">${t.license}</a><a href="${root}THIRD_PARTY_NOTICES.txt">${t.notices}</a>
  </div></footer>`
}
