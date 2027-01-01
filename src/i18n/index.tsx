import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { readRoute } from '../first-use/route'
import { initialLanguage, preference, localLink, translator, type Language } from './locale'
import { sampleLabels } from './samples'
export type { Message } from './messages'

function languageTools(
  language: Language,
  choose: (next: Language) => void,
  originalTitle: string,
) {
  return {
    ...translator(language),
    choose,
    originalTitle,
    trialName: sampleLabels(language === 'en').groupName,
    linkTo: (path: string) =>
      localLink(path, language, new URLSearchParams(location.search).has('lang')),
  }
}

const Context = createContext<ReturnType<typeof languageTools> | null>(null)
export function useI18n() {
  const tools = useContext(Context)
  if (!tools) throw Error('LanguageProvider missing')
  return tools
}

// The locale lives above all routes. It is never a workspace key or worker input.
export function LanguageProvider({ children, route }: { children: ReactNode; route: string }) {
  // The host can add a release or environment label to the HTML title.
  const [originalTitle] = useState(() =>
    document.title.replace(/Kalibrierdaten für Steuergeräte prüfen$/, 'Kalibrierdaten'),
  )
  const [language, choose] = useState(() =>
    initialLanguage(location.search, () => localStorage.getItem(preference)),
  )
  const tools = useMemo(
    () => languageTools(language, choose, originalTitle),
    [language, originalTitle],
  )
  useLayoutEffect(() => {
    document.documentElement.lang = language
    const url = new URL(location.href)
    // Keep an invalid link intact until the lazy view can reject it.
    if (url.searchParams.has('first-use') && !readRoute(url)) return
    const page = url.searchParams.has('first-use')
      ? url.searchParams.get('first-use') === 'task'
        ? 'Arbeitsauftrag'
        : 'Erstnutzung beobachten'
      : url.searchParams.has('learn')
        ? 'Lernzentrum'
        : url.searchParams.has('guide')
          ? 'Geführte Änderung'
          : url.searchParams.has('film')
            ? 'Lernzentrum'
            : url.searchParams.get('contract') === 'e8'
              ? url.searchParams.get('runbook') === '1'
                ? 'Störung und Rücknahme'
                : url.searchParams.get('archive') === '1'
                  ? 'Pilotarchiv'
                  : 'Pilotübergabe'
              : url.searchParams.get('contract') === 'e7'
                ? url.searchParams.get('kit') === '1'
                  ? 'Qualifizierungsvorlagen'
                  : url.searchParams.get('pilot') === '1'
                    ? 'Pilotversuch'
                    : url.searchParams.get('trace') === '1'
                      ? 'Ein Auftrag, zwei Fahrzeugstände'
                      : url.searchParams.get('evidence') === '1'
                        ? 'Nachweisindex'
                        : url.searchParams.get('review') === '1'
                          ? 'Unabhängige Gegenprüfung'
                          : url.searchParams.get('package') === '1'
                            ? 'Nachweispaket & Widerruf'
                            : url.searchParams.get('plan') === '1'
                              ? 'Nachweiskette prüfen'
                              : url.searchParams.get('readback') === '1'
                                ? 'Gegenimport prüfen'
                                : url.searchParams.get('imageReadback') === '1'
                                  ? 'Vollabbild abgleichen'
                                  : url.searchParams.get('corpus') === '1'
                                    ? 'Rücklesungen bündeln'
                                    : url.searchParams.get('roundtrip') === '1'
                                      ? 'Kalibrierdaten im Rundlauf'
                                      : 'ALM-Ereignisse prüfen'
                : url.searchParams.get('contract') === 'e6'
                  ? url.searchParams.get('recovery') === '1'
                    ? 'Wiederanlauf prüfen'
                    : url.searchParams.get('trace') === '1'
                      ? 'Antwortfolgen prüfen'
                      : 'API-Vertrag'
                  : url.searchParams.get('demo') === 'winter'
                    ? 'Winterversuch'
                    : null
    if (page) document.title = originalTitle.replace(/Kalibrierdaten$/, tools.tr(page))
    if (url.searchParams.has('lang') && url.searchParams.get('lang') !== language) {
      url.searchParams.set('lang', language)
      history.replaceState(history.state, '', url)
    }
    try {
      localStorage.setItem(preference, language)
    } catch {
      // The active tab can still switch languages without browser storage.
    }
  }, [language, originalTitle, tools, route])
  return <Context.Provider value={tools}>{children}</Context.Provider>
}

export function LanguageSwitch() {
  const { tr, language, choose } = useI18n()
  return (
    <div className="language-switch" role="group" aria-label={tr('Sprache')}>
      {(['de', 'en'] as const).map((code) => (
        <button
          type="button"
          key={code}
          lang={code}
          title={code === 'de' ? 'Deutsch' : 'English'}
          aria-pressed={language === code}
          onClick={() => choose(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
