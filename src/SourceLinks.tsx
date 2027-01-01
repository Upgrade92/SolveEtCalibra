import { useI18n } from './i18n'
export function SourceLinks() {
  const { tr, language } = useI18n()
  return (
    <footer className="source-links">
      <a
        target="_blank"
        rel="noopener noreferrer"
        href={language === 'de' ? './portfolio/' : './portfolio/en/'}
      >
        {tr('Über das Projekt')}
      </a>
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
