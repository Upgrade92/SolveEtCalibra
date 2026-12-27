// Trusted synthetic requests for a single reproducible profile. The observed
// replies cannot redefine a request, a principal, a scope or a starting version.
export const profile = {
  format: 'solve-et-calibra/e6-responses/1',
  scenario: 'orion-sites/1',
  contractVersion: '1.0.0',
} as const
const orion = { tenantId: 'tenant-orion', projectId: 'orion-gt', initial: 7 }
const lyra = { tenantId: 'tenant-lyra', projectId: 'orion-gt', initial: 2 }
const graz = { actorId: 'engineer-01', siteId: 'Graz' }
const pilot = { actorId: 'pilot-02', siteId: 'Ingolstadt' }
const second = { actorId: 'engineer-02', siteId: 'Ingolstadt' }

// Independent of components.examples and of the response file. The contract
// suite regenerates these pins from the Orion E3 project and manifest.
export const assets = {
  vehicleId: 'GT_EU',
  revision: '0687ce60902fdf83cd83c12fedbd9e9a818de943b981b29870eb39a1548c2d2b',
  projectSha256: '63cb0277019acb3b0469d8d446b6a630eea7bb50c8b6263f606f59c7a8e74c4b',
  modelSha256: '0c9c9660ae695654a956b145480e4bf44033000c483224906149d9511d9b39e3',
  evidenceSha256: '2224c35b98aa8d2457412e70ca00eed8e8ef349e35b9ae856336dc09a3b9cdf4',
}
const initial = {
  step: 'graz',
  operation: 'importProject',
  scope: orion,
  actor: graz,
  input: {
    ...assets,
    siteId: graz.siteId,
    importId: 'imp-041',
    buildId: 'GT.2026.041',
    expectedVersion: 7,
  },
} as const
const other = {
  ...initial,
  step: 'lyra',
  scope: lyra,
  actor: { ...graz, actorId: 'engineer-03' },
  input: { ...initial.input, buildId: 'LY.2026.041', expectedVersion: 2 },
} as const
const offline = {
  ...initial,
  step: 'offline',
  actor: second,
  input: { ...initial.input, siteId: second.siteId, buildId: 'GT.2026.042', importId: 'imp-042' },
} as const
const rules = {
  step: 'rules',
  operation: 'checkImport',
  scope: orion,
  actor: pilot,
  input: { importId: 'imp-041' },
} as const
const challenge = {
  step: 'challenge',
  operation: 'requestChallenge',
  scope: orion,
  actor: pilot,
  input: {
    importId: 'imp-041',
    decisionId: 'release-042',
    expectedVersion: 8,
    decision: 'approve',
    profile: 'webauthn',
  },
} as const
// The client echoes the challenge ID issued during this run.
const release = {
  ...challenge,
  step: 'release',
  operation: 'decideRelease',
  input: { ...challenge.input, challengeId: 'from-challenge', proofId: 'proof-042' },
} as const

export const plan = [
  initial,
  other,
  { ...initial, step: 'retry', repeat: 'graz' },
  { ...initial, step: 'collision', input: { ...initial.input, buildId: 'GT.2026.042' } },
  offline,
  { ...rules, step: 'foreign', scope: lyra, access: 'wrong-tenant' },
  rules,
  challenge,
  release,
  { ...release, step: 'receipt', repeat: 'release' },
  { ...release, step: 'spent', input: { ...release.input, decisionId: 'release-043' } },
  {
    ...offline,
    step: 'reconciled',
    input: { ...offline.input, importId: 'imp-043', expectedVersion: 8 },
  },
  { ...initial, step: 'late-retry', repeat: 'graz' },
  { ...offline, step: 'late-offline', repeat: 'offline' },
  { ...other, step: 'lyra-retry', repeat: 'lyra' },
  // Only releases:sign has been withdrawn. The pilot retains exports:read and checks:read.
  { ...release, step: 'revoked', access: 'revoked' },
  {
    step: 'export',
    operation: 'exportRelease',
    scope: orion,
    actor: pilot,
    input: { decisionId: 'release-042' },
  },
  { ...rules, step: 'current', input: { importId: 'imp-043' } },
] as const
export type Step = (typeof plan)[number]
