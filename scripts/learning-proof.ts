import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Episode } from '../src/learning/episodes'

// Only repository fixtures enter these fingerprints. Never read a user's project.
const orion = ['src/reports.ts']
const cold = [
  'examples/e8/pilot-archive.json',
  'examples/e8/pilot-archive.sha256',
  'contracts/e7/change-plan.json',
]
const inputs: Record<string, string[]> = {
  '01': [...orion, 'src/WorkspaceHome.tsx', 'src/WorkspaceSearch.tsx', 'src/Workbench.tsx'],
  '02': [
    ...orion,
    'src/seriesExample.ts',
    'src/SeriesDesk.tsx',
    'src/Comparison.tsx',
    'src/TransferPanel.tsx',
    'src/A2LFiles.tsx',
    'src/CompatibilityPanel.tsx',
    'src/ReportPages.tsx',
    'src/PartialImagePanel.tsx',
    'src/partial-image.css',
    'examples/partial-image/orion.a2l',
    'examples/partial-image/orion.map.json',
    'examples/partial-image/orion.hex',
    'examples/partial-image/orion.s19',
    'examples/partial-image/orion.bin',
    'examples/partial-image/orion.bin.map.json',
    'src/compatibility.css',
    'examples/a2l-compatibility/mixed.a2l',
    'examples/a2l-compatibility/mixed.reference.json',
    'examples/a2l-compatibility/torque.reference.json',
    'examples/a2l-compatibility/indirect.reference.json',
    'src/LayoutPreview.tsx',
    'src/FormulaPreview.tsx',
    'examples/a2l-formula/pump.a2l',
    'examples/a2l-formula/monitor.a2l',
    'examples/a2l-formula/pump.hex',
    'examples/a2l-dynamic/curve.a2l',
    'examples/a2l-dynamic/indirect.a2l',
    'examples/a2l-dynamic/short.hex',
    'examples/a2l-dynamic/long.hex',
    'examples/a2l-dynamic/indirect.s19',
    'examples/a2l-std/torque.a2l',
    'examples/a2l-std/torque.hex',
    'examples/a2l-mask/flags.a2l',
    'examples/a2l-mask/flags.hex',
  ],
  '03': [...orion, 'src/Vehicle.tsx', 'src/vehicleEvidence.ts'],
  '04': [...orion, 'src/App.tsx', 'src/i18n/actions.ts'],
  '05': [...cold, 'src/GuidedTrace.tsx', 'src/guided-trace.ts', 'src/i18n/guided-trace.ts'],
  '06': [
    ...cold,
    'examples/e7/orion-events.json',
    'examples/e7/bench.cdfx',
    'examples/e7/bench-return.json',
    'examples/e7/orion-evidence.json',
    'examples/e7/orion-vehicle.json',
    'examples/e7/qualification-kit.json',
    'examples/e8/pilot-handoff.json',
    'src/AlmGuide.tsx',
    'src/RoundtripGuide.tsx',
    'src/QualificationGuide.tsx',
    'src/KitGuide.tsx',
    'src/HandoffGuide.tsx',
    'src/ArchiveGuide.tsx',
  ],
}

export function fingerprint(episode: Episode) {
  const hash = createHash('sha256').update(JSON.stringify(episode))
  const files = episode.file.startsWith('demo-')
    ? ['scripts/demo-scenes.mjs', 'src/WorkspaceHome.tsx', 'src/App.tsx', 'src/Vehicle.tsx']
    : [...inputs[episode.id]!, 'scripts/learning-scenes.mjs']
  for (const path of [...files, 'scripts/demo-video.mjs']) {
    const content = readFileSync(new URL('../' + path, import.meta.url))
    hash.update(path).update(createHash('sha256').update(content).digest())
  }
  return hash.digest('hex')
}
