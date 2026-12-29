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
  ShiftSport: ['Sport-Schaltpunkt', 'Sport shift point'],
  ClutchFill: ['Kupplungsfüllzeit', 'Clutch fill time'],
  GearOilMax: ['Getriebeölgrenze', 'Gear oil limit'],
  LockupSpeed: ['Wandlerüberbrückung', 'Converter lock-up'],
  FanDuty: ['Lüfteransteuerung', 'Fan duty cycle'],
  TorqueMap: ['Drehmomentanforderung', 'Torque request'],
  ShiftDown: ['Zurückschalten', 'Downshift'],
  LightTimer: ['Nachlaufzeit', 'Light delay'],
  FanTarget: ['Lüfterziel', 'Fan target'],
  Brightness: ['Helligkeit', 'Brightness'],
}
const groups: Record<string, string> = {
  Kuehlkurve: 'Cooling curve',
  Fahrpedal: 'Accelerator pedal',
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
    const name = key.replace(/\[\d+\]$/, '')
    const entry = Object.hasOwn(titles, name) ? titles[name] : undefined
    return translate && entry && title === entry[0] ? entry[1] : title
  }
  return { groupName, parameterTitle }
}

// These are the exact bundled Orion GT events. Never translate user notes by matching words.
const taskTitles = new Map([
  ['c8419085ec764ed1abfab12ca0a93b61b979bf030018f16ad54faada03de0a3f', 'Compare shift points'],
  [
    'e6cf8cfba8afb9495ae388edc16bb9dc77ca7a41be2114b6295ee4fd891bce33',
    'Document the exhaust gas limit',
  ],
  ['f6fe60e5f119e72600d47fad9e2ede61fba1558899cad6182421076c0a26d13f', 'Check the fan curve'],
  ['cac3872e4fb7d04b625366f1002eb82909933e1026a563fd8c5f9cffb763307c', 'Compare cranking speed'],
])
export const translatedTask = (task: { created: string; title: string }) =>
  taskTitles.get(task.created) ?? task.title
const notes = new Map<string, string>([
  [
    '25aa610abd497147d83cbaf2611c0e2e6f8aa040d9941357a167e41e1a02e60c',
    'Engine control · software 3.4',
  ],
  ['ac4fb8be58506af200a3c678e93a6b3809820e266c107726884bfa4efec3b939', 'Reference values imported'],
  ['99696508c702af3b04d8aa5dd917c8ab3e42bdd3cabeb40824fe5a05d687c2d9', 'Warm-up calibrated'],
  [
    '74e01e34b4ba2214d00af55e79fcb83093e21cd7cc1926d1af1e41f09ac2a9ea',
    'Boost pressure, torque and cooling curve calibrated',
  ],
  [
    'd7067d925fda64083569b4678afe288fe5996c598855ee185448ee19499fb3b1',
    'Reference revision checked',
  ],
  ['3ec3eb5f05c2ccad268d5198d192b1b411871688a2b29c9933f5fed8282cef95', 'Cold-start variant'],
  ['78269310f7389b49692be76eb1743f6bef034cdaa3b7c68691c3e7b98f0c2725', 'Cold start adjusted'],
  ['dab28f796e3aae3e8e705629b934bf9f809fcb496b773fd30ef64a52b53851ca', 'Idle speed stabilized'],
  [
    '334d005fee6684bba82014a5e12f1d897757ab441d3f92015ec56bc332f6de85',
    'Flag emissions-related parameter for review',
  ],
  ['a92c8e805c9678877c997a16979dd92d5eb98b92f231692d77995e8fde6cf926', 'Cooling strategy saved'],
  ['464cafafa3045fc09848e70fdd8477228e3d9e86abfda44ff56b21a681c60fd3', 'Transmission control'],
  ['203710806305d21c0c8bddecd81408b1121f44e352e2cf882f8fe6bc94bf01cf', 'Shift points imported'],
  ['4087c8e1acaeb0d18573d42ef56801c3274a868b9a48d1a61393d6e375031cc8', 'Shift points checked'],
  [
    'a1012736a741872260fdb2f3516e3d71a3214e3977bf08fac773dd42218e567f',
    'Engine and boost pressure assigned',
  ],
  [
    '124e79c791d36ec06e5c80636f3e8c63bed560395b082be3915efbcaf6958a23',
    'Idle speed and cranking speed for a cold start',
  ],
  [
    'c8419085ec764ed1abfab12ca0a93b61b979bf030018f16ad54faada03de0a3f',
    'Compare upshift and downshift points in the reference revision.',
  ],
  ['0f61fb630f775b038def41c3dd08be650329df5f836451bad9f0d8d6fcf8ba0d', 'Shift points selected.'],
  [
    '9773a032ab100e572e13926fb4ee8374fa4c75ff600f066a4c296cbd53b2fd73',
    'Shift points checked at 3200 and 1250 rpm.',
  ],
  [
    'd83f9d9502202aa1df61dcc0044684b48bfbe37bdb2c344118d719aea1fe8e48',
    'Shift point comparison verified.',
  ],
  [
    'e6cf8cfba8afb9495ae388edc16bb9dc77ca7a41be2114b6295ee4fd891bce33',
    'Document the link between EgrLimit and RXSWIN.',
  ],
  ['88ab15b5ac420d8a919e7a22ca29309fcf29fe36f13dca4f2ede36684a447fb3', 'Review attributes opened.'],
  [
    '8e6c720af17d263036db7d4d5caa3468f1db69e676ea15a305d24881f34f0b00',
    'RXSWIN and R83 are present. Please verify the link.',
  ],
  [
    'f6fe60e5f119e72600d47fad9e2ede61fba1558899cad6182421076c0a26d13f',
    'Compare fan duty between 90 and 110 °C.',
  ],
  [
    'c72b34b08b330c9fa27222263947f178231705b034057d1dfa92b7ff408c877f',
    'Six cooling curve points selected.',
  ],
  [
    'cac3872e4fb7d04b625366f1002eb82909933e1026a563fd8c5f9cffb763307c',
    'Compare StartSpeed between Basis and Winter.',
  ],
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
