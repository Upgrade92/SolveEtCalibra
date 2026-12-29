import { roles as identifiers, type User } from '../core'
import { primary, type ProjectEntry } from '../projects'
import { english, type Message } from './messages'
import { translatedNote, translatedTask } from './samples'
import { errors } from './errors'

export type Language = 'de' | 'en'
type NamedMessage = Extract<Message, `${string}{name}${string}`>
export const preference = 'SolveEtCalibra.language'

function valid(value: string | null): value is Language {
  return value === 'en' || value === 'de'
}

export function initialLanguage(query: string, read: () => string | null): Language {
  const requested = new URLSearchParams(query).get('lang')
  if (valid(requested)) return requested
  try {
    const saved = read()
    if (valid(saved)) return saved
  } catch {
    // Storage may be blocked even in the standalone guides.
  }
  return 'de'
}

// Paths are relative to the application, including when mounted below a Pages prefix.
export function localLink(path: string, language: Language, explicit = false) {
  if (language === 'de' && !explicit) return path
  const hash = path.indexOf('#')
  const base = hash === -1 ? path : path.slice(0, hash)
  return (
    base +
    (base.includes('?') ? '&' : '?') +
    'lang=' +
    language +
    (hash === -1 ? '' : path.slice(hash))
  )
}

const germanRoles: Record<User, string> = {
  admin: 'Administrator',
  pilot: 'Kalibrierpilot',
  engineer: 'Kalibrieringenieur',
  authority: 'Prüfstelle',
}

export function translator(language: Language) {
  const locale = language === 'de' ? 'de-AT' : 'en-GB'
  const numbers = new Intl.NumberFormat(locale, { maximumSignificantDigits: 9, useGrouping: false })
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' })
  const tr = (message: Message): string => (language === 'en' ? english[message] : message)
  function errorText(raw: string) {
    if (raw === 'PROJECT_SWITCH')
      return tr('Zum Wechseln bitte Projekte wählen oder den Link in einem neuen Tab öffnen.')
    const code = raw.split(':')[0]!
    const message = Object.hasOwn(errors, code) ? errors[code]! : 'Verarbeitung fehlgeschlagen.'
    return tr(message) + ' (' + raw + ')'
  }
  return {
    language,
    tr,
    errorText,
    taskTitle: (task: { created: string; title: string }) =>
      language === 'en' ? translatedTask(task) : task.title,
    displayNote: (event: { hash: string; note: string }) =>
      language === 'en' ? translatedNote(event) : event.note,
    roles: language === 'de' ? germanRoles : identifiers,
    named: (key: NamedMessage, value: string) => tr(key).replace('{name}', () => value),
    templateCopy: (count: number, version: number, variant: string) => {
      if (language === 'de') {
        return count === 1
          ? `Den Parameter aus v${version} mit den Werten von ${variant} speichern`
          : `Die ${count} Parameter aus v${version} mit den Werten von ${variant} speichern`
      }
      return count === 1
        ? `Save the parameter from v${version} using its value from ${variant}`
        : `Save the ${count} parameters from v${version} using values from ${variant}`
    },
    parameters: (count?: number) =>
      language === 'de' || count === 1
        ? 'Parameter'
        : count === undefined
          ? 'Parameters'
          : 'parameters',
    format: numbers.format,
    stamp: (at: string) => dates.format(new Date(at)),
    projectName: (entry?: ProjectEntry) =>
      entry?.id === primary.id ? tr('Stammprojekt') : (entry?.label ?? ''),
  }
}
