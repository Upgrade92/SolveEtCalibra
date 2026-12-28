"""Second reader for the synthetic E8 fixtures. No TS imports or deployment actions."""
from hashlib import sha256
import json
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / 'contracts/e8'
DATA = ROOT / 'examples/e8'
E7 = ROOT / 'examples/e7'


def check(ok, label):
    if not ok:
        raise ValueError(label)


def unique(pairs):
    result = dict(pairs)
    check(len(result) == len(pairs), 'duplicate property')
    return result


def read(path):
    return json.loads(path.read_bytes(), object_pairs_hook=unique)


def digest(value):
    # The fixture contains integral numbers and ASCII keys only.
    raw = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
    return sha256(raw.encode()).hexdigest()


def index(rows):
    by_id = {r['id']: r for r in rows}
    check(len(by_id) == len(rows), 'duplicate record')
    return by_id


plan = read(CONFIG / 'handoff-plan.json')
schema = read(CONFIG / 'pilot-handoff.schema.json')
archive = read(DATA / 'handoff-records.json')
full = read(DATA / 'pilot-handoff.json')
blank = read(DATA / 'pilot-handoff-template.json')
Draft202012Validator.check_schema(schema)
trace = read(E7 / 'cold/trace.json')
kit = read(E7 / 'qualification-kit.json')
order = trace['order']
context = dict(tenantId=trace['tenantId'], projectId=trace['projectId'],
               orderId=order['id'], orderVersion=order['version'],
               source=order['from'], target=order['to'], build=trace['build']['id'],
               toolVersion=read(ROOT / 'package.json')['version'], mode='read-only')
targets = dict(rtoSeconds=1800, rpoSeconds=300)
pin = 'b9737fdfbca7318b2d9d737e1dcfcbc1b5b8fab0d82bc8e3baf4dff639500fdb'
check(digest(plan) == pin, 'plan')
check(plan['context'] == context == archive['context'], 'project')
check(plan['targets'] == targets, 'limits')
check(kit['tool']['orderId'] == 'CR-291' == order['id'], 'order')
check(kit['tool']['orderVersion'] == 3 == order['version'], 'order version')
check(kit['tool']['version'] == context['toolVersion'], 'tool')
trace_hash = sha256((E7 / 'cold/trace.json').read_bytes()).hexdigest()
kit_hash = sha256((E7 / 'qualification-kit.json').read_bytes()).hexdigest()
check(len(kit['evidence']) == 7 and all(e['control']['inputSha256'] == trace_hash
                                       for e in kit['evidence']), 'kit controls')
proofs = index(plan['proofs'])
check(proofs['CR-291'] == dict(id='CR-291', version=3, sha256=trace_hash), 'order reference')
check(proofs['KIT-291'] == dict(id='KIT-291', version=1, sha256=kit_hash), 'kit reference')
entries = index(archive['records'] + archive['drills'])
check(set(proofs) == set(entries) | {'CR-291', 'KIT-291'}, 'proof set')
for key, entry in entries.items():
    expected = digest(dict(context=context, record=entry))
    check(proofs[key] == dict(id=key, version=entry['version'], sha256=expected), key)
rights = entries['DATA-01']
check(not rights['writeBack'] and not rights['customerData'] and
      rights['allowed'] == ['read', 'export-locally'], 'data rights')
check(not entries['TERMS-01']['commercialGrant'], 'terms')
end = entries['EXIT-01']
check(end['exportSha256'] == [trace_hash, kit_hash], 'return contents')
check(end['returnReceipt'] == entries['FIX-01']['receipt'] == 'RETURN-02', 'receipt')
check(entries['FIX-01']['observation'] == 'OBS-01' and entries['FIX-01']['item'] == 'EXIT',
      'receipt owner')
observed = {}
for run in archive['drills']:
    start, stop = run['outage'], run['verified']
    check(run['external'] and run['point'] <= start <= run['restored'] <= stop, 'timeline')
    issues = []
    if stop - start > targets['rtoSeconds']:
        issues.append('RTO')
    if start - run['point'] > targets['rpoSeconds']:
        issues.append('RPO')
    if (run['restoredTraceSha256'], run['restoredKitSha256']) != (trace_hash, kit_hash):
        issues.append('IMAGE')
    observed[run['id']] = (stop - start, start - run['point'], issues)
check(observed == {
    'DR-01': (1080, 120, []), 'DR-02': (1800, 300, []),
    'DR-03': (1801, 300, ['RTO']), 'DR-04': (1800, 301, ['RPO']),
    'DR-05': (1080, 120, ['IMAGE']), 'DR-06': (1801, 301, ['RTO', 'RPO']),
}, 'recovery outcomes')

required = index(plan['items'])
check(set(required) == {'ORDER', 'KIT', 'DATA', 'TERMS', 'RESTORE', 'EXIT'}, 'items')
for doc in (full, blank):
    complete = doc is full
    Draft202012Validator(schema).validate(doc)
    check(doc['planSha256'] == pin and doc['profile'] == 'orion-handoff/1', 'policy')
    check(doc['context'] == context and doc['targets'] == targets, 'context')
    check(all(doc[k] is None for k in ('operatingApproval', 'license', 'independentSignature')),
          'authority')
    check(doc['drillId'] == ('DR-01' if complete else None), 'run')
    items = index(doc['items'])
    check(items.keys() == required.keys(), 'form coverage')
    for key, rule in required.items():
        link = 'DR-01' if key == 'RESTORE' else rule['evidenceId']
        expected = {k: v for k, v in rule.items() if k != 'evidenceId'}
        expected.update(status='checked' if complete else 'open',
                        evidence=proofs[link] if complete else None)
        check(items[key] == expected, key)
    check(doc['deviations'] == [dict(id='OBS-01', item='EXIT',
                                    state='resolved' if complete else 'open',
                                    resolution=proofs['FIX-01'] if complete else None)], 'deviation')
print('CR-291 · 6 items · 12 references · 6 recovery runs · OBS-01 · rehearsal only')
