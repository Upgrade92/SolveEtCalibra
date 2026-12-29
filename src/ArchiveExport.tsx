import { ActionButton } from './ActionButton'
import { useEffect, useState } from 'react'
import { ArrowRight, FileArchive, Fingerprint } from 'lucide-react'
import { createPilotArchive } from '../contracts/e8/pilot-archive'
import { sha } from './digest'
import { useI18n } from './i18n'
import { archiveCopy } from './i18n/archive'
import { save } from './workspace'
import './archive.css'

type Transfer = { archive: Uint8Array<ArrayBuffer>; receipt: Uint8Array<ArrayBuffer> }
export async function pack(bytes: Uint8Array) {
  const archive = await createPilotArchive(bytes)
  const receipt = new TextEncoder().encode((await sha(archive)) + '\n')
  return { archive, receipt }
}

export function ArchiveExport({ bytes, blocked }: { bytes: Uint8Array; blocked: boolean }) {
  const { language, linkTo } = useI18n()
  const t = archiveCopy[language]
  const [result, set] = useState<{ source: Uint8Array; transfer: Transfer | null }>()
  useEffect(() => {
    let active = true
    void pack(bytes).then(
      (transfer) => {
        if (active) set({ source: bytes, transfer })
      },
      () => {
        if (active) set({ source: bytes, transfer: null })
      },
    )
    return () => {
      active = false
    }
  }, [bytes])
  const transfer = result?.source === bytes ? result.transfer : undefined
  const file = blocked ? 'pilot-archive-blocked' : 'pilot-archive'
  return (
    <section className="card arc-send">
      <div className="kit-line">
        <h2>
          <FileArchive />
          {t.outgoing}
        </h2>
        <a href={linkTo('./?contract=e8&archive=1')} target="_blank" rel="noopener noreferrer">
          {t.verify}
          <ArrowRight />
        </a>
      </div>
      <p>{transfer === null ? t.exportError : blocked ? t.stopExport : t.send}</p>
      <div className="kit-actions">
        <ActionButton
          why={'evidence'}
          disabled={!transfer}
          onClick={() => transfer && save(file + '.json', transfer.archive)}
        >
          <FileArchive />
          {t.save}
        </ActionButton>
        <ActionButton
          why={'evidence'}
          disabled={!transfer}
          onClick={() => transfer && save(file + '.sha256', transfer.receipt)}
        >
          <Fingerprint />
          {t.saveReceipt}
        </ActionButton>
      </div>
    </section>
  )
}
