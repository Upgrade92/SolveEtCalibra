export function SourceLinks() {
  return (
    <footer className="source-links">
      <a target="_blank" rel="noopener noreferrer" href={import.meta.env.VITE_SOURCE_URL}>
        Quellcode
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
          Drittanbieter
        </a>
      )}
    </footer>
  )
}
