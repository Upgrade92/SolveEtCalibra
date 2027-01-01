import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { shorts } from '../src/learning/shorts.ts'
import shortRecords from '../src/learning/short-recordings.json' with { type: 'json' }
import { episodes } from '../src/learning/episodes.ts'
import { recordingFor } from '../src/learning/format.ts'
import { fingerprint } from './learning-proof.ts'
import records from '../src/learning/recordings.json' with { type: 'json' }

export function checkLearning({ replacing } = {}) {
  assert.equal(records.length, episodes.length)
  assert.equal(shortRecords.length, shorts.length)
  const checked = [...episodes.filter((e) => e.id !== replacing), ...shorts]
  for (const episode of checked) {
    const record = recordingFor(
      episode,
      shorts.includes(episode) ? shortRecords : records,
      fingerprint(episode),
    )
    assert(
      record,
      'Outdated learning episode ' +
        episode.id +
        '. Review the example and run npm run record:learning.',
    )
    const bytes = readFileSync(new URL('../docs/demos/' + record.file, import.meta.url))
    assert.equal(bytes.length, record.bytes, record.file)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), record.sha256, record.file)
  }
  console.log(checked.length + ' learning videos verified')
}
