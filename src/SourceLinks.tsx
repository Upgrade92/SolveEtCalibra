import { useI18n } from './i18n'
export function SourceLinks({ contract = true }: { contract?: boolean }) {
  const { tr, linkTo } = useI18n()

  return (
    <footer className="source-links">
      {contract && (
        <a target="_blank" rel="noopener noreferrer" href={linkTo('./?contract=e6')}>
          {tr('API-Vertrag')}
        </a>
      )}
      {contract && (
        <a target="_blank" rel="noopener noreferrer" href={linkTo('./?contract=e7')}>
          {tr('ALM-Ereignisse prüfen')}
        </a>
      )}
      {contract && (
        <a target="_blank" rel="noopener noreferrer" href={linkTo('./?contract=e7&roundtrip=1')}>
          {tr('Kalibrierdaten im Rundlauf')}
        </a>
      )}
      {contract && (
        <a target="_blank" rel="noopener noreferrer" href={linkTo('./?contract=e7&evidence=1')}>
          {tr('Nachweisindex')}
        </a>
      )}
      {contract && (
        <a target="_blank" rel="noopener noreferrer" href={linkTo('./?contract=e7&trace=1')}>
          {tr('Ein Auftrag, zwei Fahrzeugstände')}
        </a>
      )}
      {contract && (
        <a target="_blank" rel="noopener noreferrer" href={linkTo('./?contract=e7&pilot=1')}>
          {tr('Pilotversuch')}
        </a>
      )}
      {contract && (
        <a target="_blank" rel="noopener noreferrer" href={linkTo('./?contract=e7&kit=1')}>
          {tr('Qualifizierungsvorlagen')}
        </a>
      )}
      {contract && (
        <a target="_blank" rel="noopener noreferrer" href={linkTo('./?contract=e8')}>
          {tr('Pilotübergabe')}
        </a>
      )}
      {contract && (
        <a target="_blank" rel="noopener noreferrer" href={linkTo('./?contract=e8&archive=1')}>
          {tr('Pilotarchiv')}
        </a>
      )}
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
