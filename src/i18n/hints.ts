export const hints = {
  imageInput: [
    'Drei Dateien auswählen und Zielkennung, Basisadresse und Kartenprüfsumme angeben.',
    'Select three files and enter the target, base address and map digest.',
  ],
  formula: [
    'Rohwert und physikalische Grenzen der Formel prüfen.',
    'Check the raw value and physical limits of the formula.',
  ],
  bitMask: [
    'Nur ganze Zahlen innerhalb der Rohwertmaske sind zulässig.',
    'Enter an integer that fits the raw value mask.',
  ],
  originalBits: [
    'Zuerst ein passendes HEX- oder S19-Parameterabbild importieren.',
    'Import a matching HEX or S19 parameter image first.',
  ],
  busy: [
    'Bitte warte, bis der laufende Vorgang abgeschlossen ist.',
    'Wait for the current operation to finish.',
  ],
  first: ['Du bist bereits auf der ersten Seite.', 'You are already on the first page.'],
  last: ['Du bist bereits auf der letzten Seite.', 'You are already on the last page.'],
  firstStep: ['Das ist der erste Schritt.', 'This is the first step.'],
  lastStep: ['Das ist der letzte Schritt.', 'This is the last step.'],
  note: ['Gib einen Kommentar zur Begründung ein.', 'Enter a comment explaining your decision.'],
  role: [
    'Diese Aktion erfordert die Rolle Kalibrierpilot oder Administrator.',
    'This action requires the Calibration Pilot or Administrator role.',
  ],
  admin: [
    'Nur der Administrator darf diese Einstellung ändern.',
    'Only the Administrator can change this setting.',
  ],
  authority: [
    'Nur die Prüfstelle (Type Approval Authority) darf über dieses Review entscheiden.',
    'Only the Type Approval Authority can decide this review.',
  ],
  pilot: [
    'Wähle die Rolle Kalibrierpilot für die Freigabe.',
    'Select the Calibration Pilot role to release this revision.',
  ],
  review: [
    'Die Prüfstelle muss das offene Review zuerst bestätigen.',
    'The Type Approval Authority must confirm the pending review first.',
  ],
  rejected: [
    'Dieser Stand wurde abgelehnt. Korrigiere die Werte und lasse die neue Revision prüfen.',
    'This revision was rejected. Correct the values and have the new revision reviewed.',
  ],
  findings: ['Behebe zuerst die offenen Prüfbefunde.', 'Resolve the outstanding findings first.'],
  bench: [
    'Es fehlt ein gültiger Prüfstandsbericht für diese Revision.',
    'This revision needs a valid bench report.',
  ],
  identifier: ['Gib eine gültige, eindeutige ID ein.', 'Enter a valid unique ID.'],
  name: ['Gib einen neuen Namen ein.', 'Enter a new name.'],
  select: ['Wähle mindestens einen Parameter aus.', 'Select at least one parameter.'],
  grant: [
    'Deine Rolle hat für diese Werte nur Leserechte.',
    'Your role has read-only access to these values.',
  ],
  changed: ['Ändere zuerst den aktuellen Wert.', 'Change the current value first.'],
  verbal: ['Übernimm zuerst den zugeordneten Rohwert.', 'Apply the mapped raw value first.'],
  numeric: ['Gib einen gültigen Rohwert ein.', 'Enter a valid raw value.'],
  attr: ['Verwende jeden Attributnamen nur einmal.', 'Use each attribute name only once.'],
  merge: [
    'Entscheide alle Konflikte vor dem Zusammenführen.',
    'Resolve every conflict before merging.',
  ],
  conflictRole: [
    'Nur der Kalibrierpilot darf Konflikte auflösen.',
    'Only the Calibration Pilot can resolve conflicts.',
  ],
  title: ['Gib einen Titel für die Aufgabe ein.', 'Enter a task title.'],
  group: [
    'Wähle eine Funktionsgruppe mit Parametern.',
    'Select a function group containing parameters.',
  ],
  owner: [
    'Der zuständigen Rolle fehlen Schreibrechte für die Gruppe.',
    'The assignee needs write access to this group.',
  ],
  file: ['Wähle zuerst eine passende Datei aus.', 'Choose a matching file first.'],
  digest: [
    'Gib die vollständige SHA-256-Prüfsumme der Datei ein.',
    'Enter the full SHA-256 digest of the file.',
  ],
  setup: ['Gib einen Prüfstand und die Prüfkonfiguration an.', 'Specify the bench and test setup.'],
  unsigned: [
    'Bestätige, dass das Ausgangsabbild unsigniert ist.',
    'Confirm that the input image is unsigned.',
  ],
  selection: ['Wähle mindestens eine Variante aus.', 'Select at least one variant.'],
  vehicle: [
    'Behebe die angezeigten Sperren in der Fahrzeugzusammenstellung.',
    'Resolve the blockers shown in the vehicle configuration.',
  ],
  vehicleRole: [
    'Nur der Kalibrierpilot darf einen Fahrzeugstand erstellen.',
    'Only the Calibration Pilot can create a vehicle revision.',
  ],
  thermal: [
    'Ergänze das Thermomanagement THM_01 für den Winterversuch.',
    'Add thermal management THM_01 to complete the winter trial.',
  ],
  empty: [
    'Für diese Auswahl gibt es keine Ergebnisse.',
    'There are no results for this selection.',
  ],
  checked: [
    'Die Auswahl ist bereits geprüft. Ändere sie für eine neue Prüfung.',
    'This selection was checked. Change it to run another check.',
  ],
  template: [
    'Behebe die angezeigten Abweichungen in der Vorlagenvorschau.',
    'Resolve the issues shown in the template preview.',
  ],
  sameUnit: ['Wähle eine Variante derselben xCU.', 'Select a variant of the same xCU.'],
  draft: ['Schließe zuerst den offenen Entwurf ab.', 'Finish the current draft first.'],
  backup: [
    'Bestätige zuerst, dass deine Daten gesichert sind.',
    'Confirm your data is backed up first.',
  ],
  rule: [
    'Prüfe die Regel-ID, die Zuständigkeit und die Auswahl der Ziele.',
    'Check the rule ID, owner and targets.',
  ],
  batch: [
    'Behebe zuerst die Sperren in der Serienvorschau.',
    'Resolve the blockers in the series preview first.',
  ],
  pages: ['Prüfe alle Seiten der Vorschau.', 'Review all preview pages.'],
  confirm: [
    'Bestätige die Prüfung aller Ziele, Werte und Ausnahmen.',
    'Confirm that all targets, values and exceptions have been reviewed.',
  ],
  evidence: [
    'Für diesen Schritt fehlt noch ein gültiger Beleg.',
    'This step requires valid evidence.',
  ],
  trial: ['Gib ein gültiges Versuchskürzel ein.', 'Enter a valid trial code.'],
  decision: [
    'Vervollständige Entscheidung, Umfang und gegebenenfalls Begründung.',
    'Complete the decision, scope and reason where required.',
  ],
} as const satisfies Record<string, readonly [string, string]>
export type Hint = keyof typeof hints
