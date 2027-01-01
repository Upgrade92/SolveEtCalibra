import type { CorpusCode } from '../../contracts/e7/readback-corpus'

export type CorpusScenario = 'clean' | 'point' | 'missing' | 'copy' | 'version' | 'count' | 'local'
export type CorpusCopy = {
  intro: string
  cases: Record<CorpusScenario, readonly [string, string]>
  codes: Record<CorpusCode, string>
  success: string
  stop: string
  runs: string
  cells: string
  headings: readonly [string, string, string]
  pin: string
  pinNote: string
  files: string
  filesNote: string
  privacy: string
  sources: string
  slot: string
  agreement: string
  details: string
}
export const corpusCopy: Record<'de' | 'en', CorpusCopy> = {
  de: {
    intro:
      'Stimmen alle Rücklesungen für dieselbe Werkzeugversion? Jeder Pflichtlauf wird mit seinen Originaldateien erneut geprüft.',
    cases: {
      clean: [
        'Drei Quellen',
        'Ein Kennfeld, eine indirekte Kennlinie und ein Vollabbild wurden vor dem Versuch für dieselbe Konfiguration festgelegt. Alle drei müssen bestehen.',
      ],
      point: [
        'Achse verschoben',
        'Im Vollabbild stehen 300 Nm bei 1.500 rpm und 30 °C. Die Rücklesung meldet denselben Wert bei 2.000 rpm. Das ist ein anderer Betriebspunkt.',
      ],
      missing: [
        'Pflichtlauf fehlt',
        'Die sechs Dateien der Kennlinie fehlen. Die vereinbarte Zahl der Zellen bleibt gleich.',
      ],
      copy: [
        'Umbenannte Kopie',
        'Eine Kopie der ersten A2L trägt den Dateinamen der zweiten. Die Prüfung vergleicht den Inhalt mit der vorab hinterlegten Prüfsumme.',
      ],
      version: [
        'Andere Version',
        'Für die Kennlinie steht LAB 2.0.1 im Einzelplan. Vereinbart war LAB 2.0.0.',
      ],
      count: [
        'Falsche Zähler',
        'Das Kennfeld soll eine Zelle mehr enthalten, die Kennlinie eine weniger. Die Summe stimmt trotzdem. Erst die Einzelpläne zeigen den Fehler.',
      ],
      local: [
        'Eigene Dateien prüfen',
        'Die Prüfung läuft lokal in diesem Tab. Die ausgewählten Dateien bleiben außerhalb deines Projekts.',
      ],
    },
    codes: {
      INPUT: 'Dateiformat, Größe oder Pflichtfelder prüfen.',
      PIN: 'Die Prüfsumme passt nicht zu corpus.json. Mit der separat verwahrten Fassung abgleichen.',
      SOURCE: 'Die A2L ist doppelt vorhanden oder weicht von der geplanten Quelle ab.',
      MISSING: 'Es fehlt der Prüfplan oder mindestens eine Pflichtdatei.',
      EXTRA: 'Unbekannte Datei, zusätzlicher Lauf oder mehrere Abbilder für denselben Lauf.',
      DUPLICATE: 'Dateiname, Laufkennung oder Einzelplan kommt mehrfach vor.',
      PLAN: 'Einzelplan, Kennung oder Abbildformat weicht von der Vereinbarung ab.',
      TOOL: 'Werkzeug, Version und Konfiguration müssen für alle Läufe übereinstimmen.',
      TIME: 'Den Korpus nach den Einzelplänen und vor der ersten Rücklesung festlegen.',
      COUNT: 'Die geplanten Zellzahlen stimmen nicht mit den Einzelprüfungen überein.',
      READBACK: 'Die Einzelprüfung meldet eine Abweichung. Das betroffene Feld steht beim Lauf.',
    },
    success: 'Alle Pflichtläufe bestanden',
    stop: 'Prüfung nicht bestanden',
    runs: 'Läufe bestanden',
    cells: 'Zellen stimmen überein',
    headings: ['Kennfeld · HEX', 'Kennlinie · S19', 'Vollabbild · BIN'],
    pin: 'Separate Prüfsumme',
    pinNote: 'Die vorab gesicherte SHA-256-Datei für corpus.json auswählen.',
    files: 'Korpus und Originale',
    filesNote:
      'corpus.json und je Lauf sechs Dateien zusammen auswählen. Ab 01 jeweils .plan.json, .a2l, Abbild, .cdfx oder .map.json, .receipt.json und .capture.json.',
    privacy:
      'Der JSON-Befund enthält Positionen, Prüfprofile, Status, Fehlerfelder und Zähler. Dateinamen, Messwerte und Identitäten bleiben privat.',
    sources:
      'Drei bis 32 unterschiedliche A2L-Dateien pro Werkzeugstand. Eine einzelne Abweichung stoppt den Gesamtbefund.',
    slot: 'Lauf',
    agreement: 'Übereinstimmung',
    details: 'Einzelprüfungen',
  },
  en: {
    intro:
      'Do all readbacks agree for the same tool version? Each required run is checked again against its original files.',
    cases: {
      clean: [
        'Three sources',
        'A map, an indirect curve and a full image were selected for one configuration before the trial. All three must pass.',
      ],
      point: [
        'Shifted axis',
        'The full image specifies 300 Nm at 1,500 rpm and 30 °C. The readback reports the same value at 2,000 rpm, a different operating point.',
      ],
      missing: [
        'Missing run',
        'All six files for the curve are missing. The agreed cell count stays the same.',
      ],
      copy: [
        'Renamed copy',
        'A copy of the first A2L carries the name of the second. Its contents are checked against the agreed digest.',
      ],
      version: [
        'Different version',
        'The curve plan specifies LAB 2.0.1. The agreed version is LAB 2.0.0.',
      ],
      count: [
        'Incorrect counts',
        'One extra cell in the map and one fewer in the curve leave the total unchanged. The individual plans reveal both errors.',
      ],
      local: [
        'Check local files',
        'Checks run locally in this tab. The selected files stay outside your project.',
      ],
    },
    codes: {
      INPUT: 'Check the file format, size and required fields.',
      PIN: 'The digest does not match corpus.json. Check the separately stored reference.',
      SOURCE: 'An A2L is duplicated or differs from the planned source.',
      MISSING: 'The corpus plan or at least one required file is missing.',
      EXTRA: 'Unexpected file, unplanned run or more than one image in a run.',
      DUPLICATE: 'A file name, run ID or individual plan occurs more than once.',
      PLAN: 'Individual plan, run ID or image format differs from the agreement.',
      TOOL: 'Tool, version and configuration must match across all runs.',
      TIME: 'Freeze the corpus after the individual plans and before the first readback.',
      COUNT: 'The planned cell counts disagree with the individual checks.',
      READBACK: 'An individual check found a mismatch. See the affected field under the run.',
    },
    success: 'All required runs passed',
    stop: 'Check failed',
    runs: 'runs passed',
    cells: 'cells match',
    headings: ['Map · HEX', 'Curve · S19', 'Full image · BIN'],
    pin: 'Separate digest',
    pinNote: 'Select the SHA-256 file saved for corpus.json before the trial.',
    files: 'Corpus and originals',
    filesNote:
      'Select corpus.json and six files per run together. Starting at 01 include .plan.json, .a2l, image, .cdfx or .map.json, .receipt.json and .capture.json.',
    privacy:
      'The JSON contains positions, profiles, status, error fields and counts. File names, readings and identities stay private.',
    sources:
      'Use three to 32 distinct A2L files per tool version. A single mismatch fails the entire corpus.',
    slot: 'Run',
    agreement: 'Match',
    details: 'Individual checks',
  },
}
