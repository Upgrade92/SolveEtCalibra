import type { Page } from '@playwright/test'

const destinations = {
  Kalibrierdaten: ['Kalibrieren'],
  Projektübersicht: ['Kalibrieren'],
  Vergleich: ['Varianten'],
  Varianten: ['Varianten', 'Verzweigen & zusammenführen'],
  Vorlagen: ['Varianten'],
  Variantenserien: ['Varianten'],
  Fahrzeug: ['Fahrzeug', 'Fahrzeug konfigurieren'],
  Komponenten: ['Fahrzeug'],
  Aufgaben: ['Prüfen & Freigeben'],
  Prüfung: ['Prüfen & Freigeben'],
  'Audit-Log': ['Prüfen & Freigeben'],
  'Project overview': ['Calibrate'],
  'Calibration data': ['Calibrate'],
  Comparison: ['Variants'],
  Variants: ['Variants', 'Branch & merge'],
  Templates: ['Variants'],
  'Variant series': ['Variants'],
  Vehicle: ['Vehicle', 'Configure vehicle'],
  Components: ['Vehicle'],
  Tasks: ['Review & release'],
  Review: ['Review & release'],
  'Audit log': ['Review & release'],
  'Access rights': [],
} as const
export async function navigate(page: Page, destination: keyof typeof destinations) {
  const nav = page.locator('#navigation nav')
  await nav.waitFor({ state: 'attached' })
  const menu = page.locator('header button[aria-controls="navigation"]')
  if ((await menu.isVisible()) && !(await page.locator('.shell.open').count())) await menu.click()
  const [group, leaf] = destinations[destination]
  if (group) {
    const toggle = nav.getByRole('button', { name: group, exact: true })
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  }
  await nav.getByRole('button', { name: leaf ?? destination, exact: true }).click()
}
