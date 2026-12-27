import type { Language } from './locale'

const de = {
  title: 'API-Vertrag für Orion GT',
  intro: 'Ein Fahrzeugstand, zwei Standorte. Verfolge den Weg vom Import bis zum Freigabenachweis.',
  notice: 'Synthetische Beispiele · Kein API-Aufruf und kein Zugriff auf lokale Projekte.',
  download: 'OpenAPI herunterladen',
  steps: 'Beispielablauf',
  request: 'Anfrage',
  response: 'Antwort',
  get: 'Diese Abfrage hat keinen Nachrichtenkörper.',
  import: 'Stand importieren',
  imported:
    'Graz liefert die Prüfsummen von Projekt, Sollmodell und Fahrzeugmanifest. Die erwartete Version 7 stimmt. Der Import wird einmal als Version 8 verbucht.',
  retry: 'Übertragung wiederholen',
  repeated:
    'Die erste Antwort ging verloren. Graz sendet dieselbe Anfrage erneut. Die Antwort bleibt unverändert bei Version 8. Es entsteht keine zweite Buchung.',
  reuse: 'Import-ID erneut verwenden',
  reused:
    'Die gleiche Import-ID trägt jetzt eine andere Build-ID. Der Auftrag wird abgewiesen. Für einen geänderten Inhalt ist eine neue Import-ID nötig.',
  offline: 'Offline-Konflikt erkennen',
  stale:
    'Ingolstadt hat auf Version 7 weitergearbeitet. Inzwischen gilt Version 8. Beide Stände müssen verglichen und die Änderungen abgeglichen werden. Version 8 bleibt erhalten.',
  check: 'Regeln prüfen',
  checked:
    'Die Prüfergebnisse zu GT-01 und GT-02 beziehen sich auf dieselbe Fahrzeugrevision. Beide Regeln sind erfüllt. Die Freigabe steht noch aus.',
  binding: 'Entscheidung vorbereiten',
  bound:
    'Die Prüfanfrage bindet Person, Rolle, Mandant, Revision und Nachweise an eine einmalige Challenge. Ihre Gültigkeit ist zeitlich begrenzt.',
  release: 'Freigabe nachweisen',
  released:
    'Dieses Beispiel setzt eine erfolgreich geprüfte Signatur beim Betreiber voraus. Die lokale Rollenwahl und eine Beleg-ID allein reichen dafür nicht aus.',
  export: 'Nachweis exportieren',
  exported:
    'Der historische Index verbindet Build, Entscheidung und Prüfsummen. Eine spätere Änderung des Projekts ändert diesen Nachweis nicht.',
} as const

const en: Record<keyof typeof de, string> = {
  title: 'Orion GT API contract',
  intro: 'One vehicle configuration, two sites. Follow an import through to its release evidence.',
  notice: 'Synthetic examples · No API calls or access to local projects.',
  download: 'Download OpenAPI',
  steps: 'Example workflow',
  request: 'Request',
  response: 'Response',
  get: 'This request has no message body.',
  import: 'Import a revision',
  imported:
    'Graz submits checksums for the project, target model and vehicle manifest. The expected version matches version 7. The import is recorded once as version 8.',
  retry: 'Retry a transfer',
  repeated:
    'The first response was lost. Graz sends the same request again and receives the original version 8 response. No second change is recorded.',
  reuse: 'Reuse an import ID',
  reused:
    'The same import ID now carries a different build ID. The request is rejected. Changed content needs a new import ID.',
  offline: 'Detect an offline conflict',
  stale:
    'Ingolstadt worked offline on version 7. Version 8 is now current. Compare the revisions and reconcile the changes. Version 8 remains intact.',
  check: 'Check the rules',
  checked:
    'The results for GT-01 and GT-02 refer to the same vehicle revision. Both rules pass. Release is still pending.',
  binding: 'Prepare the decision',
  bound:
    'A single-use challenge binds the person, role, tenant, revision and evidence to this decision. The challenge expires at the specified time.',
  release: 'Record release evidence',
  released:
    'This example assumes the operator successfully verified a signature. A local role selection and a proof ID alone cannot authorize release.',
  export: 'Export the evidence',
  exported:
    'The historical index links the build, decision and checksums. Later project edits leave this record unchanged.',
}
export const contractCopy: Record<Language, typeof en> = { de, en }
