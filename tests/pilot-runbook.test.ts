import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { canonical } from '../src/digest'
import { createPilotArchive, readPilotArchive } from '../contracts/e8/pilot-archive'
import {
  readPilotRunbook,
  runbookSchema,
  maxBytes,
  type PilotRunbook,
} from '../contracts/e8/pilot-runbook'
import handoffPlan from '../contracts/e8/handoff-plan.json'
import { cases, selection, rehearse, delayCase } from '../src/runbook-examples'
import plan from '../contracts/e8/runbook-plan.json'

const reference = 'examples/e8/pilot-runbook.json'
const file = (name: string) => readFileSync(name)
const sample = (): PilotRunbook => JSON.parse(file(reference).toString())
const bytes = (x: unknown) => Buffer.from(JSON.stringify(x, null, 2) + '\n')
const hash = (x: string | Buffer) => createHash('sha256').update(x).digest('hex')
const boundary = {
  purpose: 'rehearsal-only',
  operatingApproval: null,
  independentSignature: null,
  license: null,
}
const read = (d: PilotRunbook) => readPilotRunbook(bytes(d))
async function reject(change: (d: PilotRunbook) => void, code: string, step?: number) {
  const d = sample()
  change(d)
  const r = await read(d)
  expect(r).toMatchObject({ ...boundary, ok: false, issue: { code, ...(step ? { step } : {}) } })
  expect(r).not.toHaveProperty('completed')
}

describe('P4.34 · failed update and rollback of CR-291', () => {
  it('starts with the failed candidate, stops, escalates and verifies both evidence snapshots against the archived drill', async () => {
    const d = sample()
    expect(d.archive).toEqual(file('examples/e8/pilot-archive.json').toString())
    expect(plan.archiveSha256).toBe(file('examples/e8/pilot-archive.sha256').toString().trim())
    expect(d.planSha256).toEqual(hash(canonical(plan)))
    expect(d.events.map((e) => [e.kind, e.owner, e.at])).toEqual([
      ['BASELINE', 'OPS', 3480],
      ['UPDATE_FAILED', 'OPS', 3600],
      ['STOP', 'CAL', 3645],
      ['ESCALATE', 'PILOT-LEAD', 3720],
      ['ROLLBACK', 'OPS', 4590],
      ['VERIFY', 'QA', 4680],
    ])
    const r = await readPilotRunbook(file(reference))
    expect(r).toMatchObject({
      ...boundary,
      ok: true,
      incidentId: 'INC-291',
      orderId: 'CR-291',
      completed: 6,
      inputSha256: hash(file(reference)),
      archiveSha256: plan.archiveSha256,
      planSha256: d.planSha256,
      restoredVersion: '0.1.0',
      drillId: 'DR-01',
      elapsed: { stopSeconds: 45, escalateSeconds: 120, rtoSeconds: 1080, rpoSeconds: 120 },
    })
    expect(r).toEqual(await read(sample()))
    expect(r).not.toHaveProperty('issue')
  })
  it('stops at the first incorrect or absent responsibility, including self-review', async () => {
    for (let i = 0; i < 6; i++)
      for (const owner of [null, '', 'UNKNOWN', 'QA', 'CAL', 'OPS', 'PILOT-LEAD']) {
        if (sample().events[i]!.owner !== owner)
          await reject(
            (d) => {
              d.events[i]!.owner = owner
            },
            'OWNER',
            i + 1,
          )
      }
    await reject(
      (d) => {
        d.events[3]!.target = 'QA'
      },
      'OWNER',
      4,
    )
  })
  it('requires the complete sequence once each and strictly increasing integer times', async () => {
    for (let i = 0; i < 6; i++) {
      await reject((d) => {
        d.events.splice(i, 1)
      }, 'ORDER')
      await reject((d) => {
        d.events.splice(i, 0, d.events[i]!)
      }, 'ORDER')
      if (i)
        await reject(
          (d) => {
            d.events[i]!.at = d.events[i - 1]!.at
          },
          'TIME',
          i + 1,
        )
      for (let j = 0; j < i; j++) {
        await reject((d) => {
          const a = d.events
          ;[a[i], a[j]] = [a[j]!, a[i]!]
        }, 'ORDER')
        await reject((d) => {
          const a = d.events
          ;[a[i]!.at, a[j]!.at] = [a[j]!.at, a[i]!.at]
        }, 'TIME')
      }
    }
  })
  it('uses the failure as the origin of both response clocks, including equality and one second late', async () => {
    const d = sample()
    d.events[2]!.at = 3660
    d.events[3]!.at = 3780
    expect(await read(d)).toMatchObject({
      ok: true,
      elapsed: { stopSeconds: 60, escalateSeconds: 180 },
    })
    await reject(
      (x) => {
        x.events[2]!.at = 3661
      },
      'STOP_LATE',
      3,
    )
    await reject(
      (x) => {
        x.events[3]!.at = 3781
      },
      'ESCALATION_LATE',
      4,
    )
    await reject(
      (x) => {
        x.events[5]!.at = 5401
      },
      'RTO',
      6,
    )
    await reject(
      (x) => {
        x.events[0]!.at = 3299
      },
      'RPO',
      1,
    )
    for (const i of [0, 1, 4, 5])
      await reject(
        (x) => {
          x.events[i]!.at++
        },
        'DRILL',
        i + 1,
      )
  })
  it('rejects a wrong version, copied evidence or a different case even if its own values agree', async () => {
    for (let i = 0; i < 6; i++)
      await reject(
        (d) => {
          d.events[i]!.version = '0.1.2'
        },
        'VERSION',
        i + 1,
      )
    for (const i of [0, 5]) {
      await reject(
        (d) => {
          d.events[i]!.evidence = null
        },
        'EVIDENCE',
        i + 1,
      )
      await reject(
        (d) => {
          d.events[i]!.evidence = d.events[5 - i]!.evidence
        },
        'EVIDENCE',
        i + 1,
      )
      for (const key of ['archiveSha256', 'kitSha256', 'traceSha256'] as const)
        await reject(
          (d) => {
            d.events[i]!.evidence![key] = '0'.repeat(64)
          },
          'EVIDENCE',
          i + 1,
        )
    }
    await reject(
      (d) => {
        d.events[2]!.evidence = d.events[0]!.evidence
      },
      'EVIDENCE',
      3,
    )
    await reject(
      (d) => {
        d.events[5]!.evidence!.orderId = 'CR-292'
      },
      'EVIDENCE',
      6,
    )
    await reject((d) => {
      d.context.orderVersion++
    }, 'CONTEXT')
    await reject((d) => {
      d.incidentId = 'INC-292'
    }, 'CONTEXT')
    await reject((d) => {
      d.planSha256 = '0'.repeat(64)
    }, 'PLAN')
  })
  it('replays the supplied archive, including a real blocked handoff and a valid but different delivery', async () => {
    const form = JSON.parse(file('examples/e8/pilot-handoff.json').toString())
    form.deviations[0].state = 'open'
    form.deviations[0].resolution = null
    const blocked = Buffer.from(await createPilotArchive(bytes(form))).toString()
    const r = sample()
    r.archive = blocked
    for (const e of r.events) if (e.evidence) e.evidence.archiveSha256 = hash(blocked)
    expect(await read(r)).toMatchObject({
      ...boundary,
      ok: false,
      issue: { code: 'BLOCKED' },
      archiveIssue: 'BLOCKED',
    })
    await reject((d) => {
      d.archive += ' '
    }, 'RECEIPT')
    await reject((d) => {
      d.archive = d.archive.replace('OrionCold', 'OrionElse')
    }, 'ARCHIVE')
    await reject((d) => {
      d.archive = '{}'
    }, 'ARCHIVE')
  })
  it('does not substitute the equally valid DR-02 delivery for the agreed DR-01', async () => {
    const form = JSON.parse(file('examples/e8/pilot-handoff.json').toString())
    form.drillId = 'DR-02'
    form.items.find((i: { id: string }) => i.id === 'RESTORE').evidence = handoffPlan.proofs.find(
      (p) => p.id === 'DR-02',
    )
    const alternate = await createPilotArchive(bytes(form))
    expect(await readPilotArchive(alternate)).toMatchObject({
      ok: true,
      handoff: { recovery: { drillId: 'DR-02' } },
    })
    const d = sample()
    d.archive = Buffer.from(alternate).toString()
    for (const e of d.events) if (e.evidence) e.evidence.archiveSha256 = hash(d.archive)
    expect(await read(d)).toMatchObject({ ...boundary, ok: false, issue: { code: 'RECEIPT' } })
  })
  it('admits only exported synthetic cases, including exact slider limits, in the public view', async () => {
    const inputs = [
      ...cases.map(selection),
      ...[60, 179, 180, 181, 182, 240].map((seconds) => ({
        seconds,
        scenario: delayCase(seconds),
      })),
    ]
    for (const input of inputs) {
      const built = await rehearse(input)
      expect(built!.report.ok).toBe(input.scenario === 'reference')
      const reopened = await rehearse(new File([built!.bytes], 'scenario.json'))
      expect(reopened?.report).toEqual(built!.report)
      expect(reopened?.scenario).toBe(input.scenario)
    }
    const foreign = sample()
    foreign.events[2]!.at++
    expect((await read(foreign)).ok).toBe(true)
    expect(await rehearse(new File([bytes(foreign)], 'private.json'))).toBeNull()
  })
  it('rejects invalid bytes, rounded timestamps, duplicate keys and unknown fields without echoing user text', async () => {
    const raw = file(reference).toString()
    for (const data of [
      Buffer.alloc(maxBytes + 1),
      Buffer.from([255]),
      Buffer.from(raw.replace('3480', '3480.00000000000001')),
      Buffer.from(raw.replace('"incidentId":', '"incidentId":"PRIVATE","incidentId":')),
      bytes({ ...sample(), verdict: 'PRIVATE' }),
    ]) {
      const r = await readPilotRunbook(data)
      expect(r).toMatchObject({ ...boundary, ok: false, issue: { code: 'INPUT' } })
      expect(JSON.stringify(r)).not.toContain('PRIVATE')
    }
    expect(JSON.parse(file('contracts/e8/pilot-runbook.schema.json').toString())).toEqual(
      z.toJSONSchema(runbookSchema),
    )
  })
  it('reproduces the same report in a new CLI process, with distinct exit codes for stop and bad input', async ({
    onTestFinished,
  }) => {
    const folder = mkdtempSync(join(tmpdir(), 'sec-runbook-'))
    onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
    const late = join(folder, 'late.json')
    const d = sample()
    d.events[3]!.at = 3781
    writeFileSync(late, bytes(d))
    for (const [path, status] of [
      [reference, 0],
      [late, 2],
      ['package.json', 1],
    ] as const) {
      const result = spawnSync(process.execPath, ['scripts/check-runbook.mjs', path], {
        encoding: 'utf8',
      })
      expect(result.status, result.stderr).toBe(status)
      expect(JSON.parse(result.stdout)).toEqual({
        version: 1,
        ...(await readPilotRunbook(file(path))),
      })
    }
  })
})
