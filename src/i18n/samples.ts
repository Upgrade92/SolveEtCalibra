// Display aliases for the bundled examples only. Never feed these back into commands.
const titles: Record<string, readonly [string, string]> = {
  IdleSpeed: ['Leerlaufdrehzahl', 'Idle speed'],
  TorqueLimit: ['Drehmomentgrenze', 'Torque limit'],
  RevLimit: ['Abregeldrehzahl', 'Engine speed limit'],
  BoostTarget: ['Ladedruck Sollwert', 'Target boost pressure'],
  ThrottleMax: ['Drosselklappenwinkel', 'Throttle angle'],
  FuelPressure: ['Kraftstoffdruck', 'Fuel pressure'],
  InjectionTime: ['Einspritzdauer', 'Injection duration'],
  CoolantTarget: ['Kühlmittel Sollwert', 'Target coolant temperature'],
  FanStart: ['Lüftereinschaltung', 'Fan activation'],
  OilTempMax: ['Öltemperaturgrenze', 'Oil temperature limit'],
  StartSpeed: ['Startdrehzahl', 'Cranking speed'],
  LambdaTarget: ['Lambda Sollwert', 'Target lambda'],
  EgrLimit: ['Abgasrückführung', 'Exhaust gas recirculation'],
  CatalystTemp: ['Katalysatortemperatur', 'Catalyst temperature'],
  ShiftUp: ['Hochschalten', 'Upshift'],
  ShiftDown: ['Zurückschalten', 'Downshift'],
  LightTimer: ['Nachlaufzeit', 'Light delay'],
  FanTarget: ['Lüfterziel', 'Fan target'],
  Brightness: ['Helligkeit', 'Brightness'],
}
const groups: Record<string, string> = {
  Motor: 'Engine',
  Getriebe: 'Transmission',
  Thermik: 'Thermal management',
  Luftpfad: 'Air path',
  Abgas: 'Exhaust',
  Kraftstoff: 'Fuel',
  Bordnetz: 'Body electronics',
  Anzeige: 'Display',
  Licht: 'Lighting',
}

export function sampleLabels(translate: boolean) {
  const groupName = (name: string) =>
    translate && Object.hasOwn(groups, name) ? groups[name]! : name
  const parameterTitle = (key: string, title?: string) => {
    const entry = Object.hasOwn(titles, key) ? titles[key] : undefined
    return translate && entry && title === entry[0] ? entry[1] : title
  }
  return { groupName, parameterTitle }
}

// These are the exact bundled Orion GT events. Never translate user notes by matching words.
const notes = new Map<string, string>([
  [
    '6f2b07eef35f7a69e1932c9d427ea418e61bed1f93c26f7bdbe798867a600652',
    'Sample project initialized',
  ],
  [
    '099fb95cb9a5a8b7cf39ec05dd86b739c129d37bf8eb0ca0601870eb6d9fcee6',
    'Engine control · software 3.4',
  ],
  ['28388932a32d807ede808cda83cbba13193a2c37e73501408b9e68d978d23a48', 'Reference values imported'],
  ['5b92fc31133b3677243b9fae5c2d7a15c8e096717da9a33b641cbf82ecc0bb83', 'Warm-up calibrated'],
  [
    'd72bbe2852261ff743c1c3b26f2f95ad8691093c97f721b7f071aa217800bf6c',
    'Reference revision checked',
  ],
  ['38b966318c3acd9ebf9af085090556b458fd7fe7e41a805194b6fc6a0cb00612', 'Cold-start variant'],
  ['9c4cacc4f3175697b5cf97482944a618ea6d8c226831643ab9bfe1a73075d633', 'Cold start adjusted'],
  ['c2d84aabbcf583764042b8abf539898f9256262a2f802271f3eec7084369bfa1', 'Idle speed stabilized'],
  [
    '06a197c9c4ace4dffa5fe761dec1a1037b497817110332baa4349d2e741b64de',
    'Flag emissions-related parameter for review',
  ],
  ['dde0c8dd118929c1d0d4317684a0c01ad8ab87dd5e075fd27978b4c3c5626eaa', 'Cooling strategy saved'],
  ['6638cc92074f5a98e1d2ac111460fdd9d0af85e9c020ecc284505d0e6e6e6019', 'Transmission control'],
  ['7ad0e86d45e0cbfedb41ca58f6423923076f461491532a7ff190a60b4b273ef4', 'Shift points imported'],
  ['841cb1e1f9b921c4f050e72914aad36a93bf070fc453a6914fe9520e063af808', 'Shift points checked'],
  [
    '5b3a1b4ad25fa2582034efddd13d80d3acc91007928418e0e3a1bad0dd461266',
    'Engine and boost pressure assigned',
  ],
  [
    '68e35d505c29a672b1367c55ba40e827ac77782debcb5a8f2b4e829c5c91f060',
    'Idle speed and cranking speed for a cold start',
  ],
])
export function translatedNote({ hash, note }: { hash: string; note: string }) {
  return notes.get(hash) ?? note
}
