import { useI18n } from './i18n'
import { destinations, type Destination } from './workspace-home'

const guides: Destination[] = [
  'API-Vertrag',
  'ALM-Ereignisse prüfen',
  'Kalibrierdaten im Rundlauf',
  'Nachweisindex',
  'Ein Auftrag, zwei Fahrzeugstände',
  'Pilotversuch',
  'Qualifizierungsvorlagen',
  'Pilotübergabe',
  'Pilotarchiv',
]
export function SourceLinks({ contract = true }: { contract?: boolean }) {
  const { tr, linkTo } = useI18n()

  return (
    <footer className="source-links">
      {contract &&
        guides.map((name) => (
          <a key={name} target="_blank" rel="noopener noreferrer" href={linkTo(destinations[name])}>
            {tr(name)}
          </a>
        ))}
      <a target="_blank" rel="noopener noreferrer" href={import.meta.env.VITE_SOURCE_URL}>
        {tr('Quellcode')}
      </a>
      <a
        target="_blank"
        rel="noopener noreferrer"
        href={import.meta.env.DEV ? './LICENSE' : './LICENSE.txt'}
      >
        AGPL-3.0
      </a>
      {import.meta.env.PROD && (
        <a target="_blank" rel="noopener noreferrer" href="./THIRD_PARTY_NOTICES.txt">
          {tr('Drittanbieter')}
        </a>
      )}
    </footer>
  )
}
