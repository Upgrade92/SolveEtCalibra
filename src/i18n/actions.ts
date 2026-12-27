import type { actions } from '../reports'

// The audit search index supports both languages, independently of the current UI.
export const englishActions = {
  'Integrationsmodell aktiviert': 'Integration model activated',
  Freigegeben: 'Released',
  'Review bestätigt': 'Review confirmed',
  'Aufgabe angelegt': 'Task created',
  'Aufgabe neu zugewiesen': 'Task reassigned',
  'Aufgabenstatus geändert': 'Task status changed',
  'Schema angelegt': 'Schema created',
  'Projekt benannt': 'Project named',
  'Werte geändert': 'Values changed',
  'CDFX importiert': 'CDFX imported',
  'Attribute geändert': 'Attributes changed',
  'Schema gewechselt': 'Schema changed',
  'Variante angelegt': 'Variant created',
  'Varianten vereint': 'Variants merged',
  'Vorlage erstellt': 'Template created',
  'Vorlage übernommen': 'Template applied',
  'Komponente erstellt': 'Component created',
  'Komponente angewendet': 'Component applied',
  'Rechte geändert': 'Permissions changed',
  'Fahrzeug gebündelt': 'Vehicle assembled',
} as const satisfies Record<(typeof actions)[keyof typeof actions], string>
