"""Independent reader for the published CR-291 example, not a general archive importer."""
from hashlib import sha256
import json
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / 'contracts/e8'
DATA = ROOT / 'examples/e8'
SOURCES = [
    'examples/e7/cold/trace.json',
    'examples/e7/cold/controller.txt',
    'examples/e7/cold/engine.a2l',
    'examples/e7/cold/winter.cdfx',
    'examples/e7/cold/return.cdfx',
    'contracts/e7/change-plan.json',
    'examples/e7/qualification-kit.json',
    'contracts/e7/qualification-plan.json',
    'contracts/e8/handoff-plan.json',
    'examples/e8/handoff-records.json',
    'examples/e8/pilot-handoff.json',
]
PIN = 'f3e30dea8e54aeb732f8d9ec32b7220d45c930e7ba8c7e557c1342594127e4a0'


def check(ok, label):
    if not ok:
        raise ValueError(label)


def unique(pairs):
    result = dict(pairs)
    check(len(result) == len(pairs), 'duplicate property')
    return result


def read(raw):
    return json.loads(raw.decode('utf-8'), object_pairs_hook=unique)


def digest(raw):
    return sha256(raw).hexdigest()


def canonical_hash(obj):
    # This profile contains ASCII property names and integral numbers.
    return digest(json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode())


raw = (DATA / 'pilot-archive.json').read_bytes()
check(len(raw) <= 256 * 1024, 'size')
check((DATA / 'pilot-archive.sha256').read_bytes() == (digest(raw) + '\n').encode(), 'receipt')
archive = read(raw)
schema = read((CONFIG / 'pilot-archive.schema.json').read_bytes())
Draft202012Validator.check_schema(schema)
Draft202012Validator(schema).validate(archive)
plan = read((CONFIG / 'archive-plan.json').read_bytes())
check(canonical_hash(plan) == archive['planSha256'] == PIN, 'plan')
check(archive['profile'] == plan['profile'] == 'orion-archive/1', 'profile')
check(archive['context'] == plan['context'], 'context')

# Only compile-time paths, never names from the archive, reach the file system.
originals = {Path(p).name: (ROOT / p).read_bytes() for p in SOURCES}
names = [*originals, 'pilot-handoff-report.json']
check([f['name'] for f in archive['files']] == names, 'inventory')
files = {f['name']: f['text'].encode() for f in archive['files']}
for name, original in originals.items():
    check(files[name] == original, name)
manifest = [dict(name=k, size=len(v), sha256=digest(v)) for k, v in files.items()]
check(manifest == archive['manifest'], 'manifest')
check(canonical_hash(manifest) == archive['manifestSha256'], 'manifest digest')
check(manifest[:10] == plan['pinned'] and names[10:] == plan['generated'], 'profile contents')

docs = {k: read(v) for k, v in files.items() if k.endswith('.json')}
trace = docs['trace.json']
check(trace['build']['softwareSha256'] == digest(files['controller.txt']), 'build')
check(trace['build']['a2lSha256'] == digest(files['engine.a2l']), 'a2l')
check(trace['exchange']['handoffSha256'] == digest(files['winter.cdfx']), 'handoff')
check(trace['exchange']['returnSha256'] == digest(files['return.cdfx']), 'return')
pairs = docs['qualification-kit.json']['evidence']
trace_hash = digest(files['trace.json'])
kit_hash = digest(files['qualification-kit.json'])
check(len(pairs) == 7 and all(p['control']['inputSha256'] == trace_hash for p in pairs), 'controls')

# Rebuild the success report without using any fields from the archived result.
rules = docs['handoff-plan.json']
records = docs['handoff-records.json']
form = docs['pilot-handoff.json']
check(form['context'] == records['context'] == rules['context'] == plan['context'], 'handoff')
check(form['profile'] == rules['profile'] and form['planSha256'] == canonical_hash(rules), 'rules')
check(form['targets'] == rules['targets'] == dict(rtoSeconds=1800, rpoSeconds=300), 'targets')
check(all(form[k] is None for k in ('operatingApproval', 'license', 'independentSignature')), 'scope')
proofs = {p['id']: p for p in rules['proofs']}
check(proofs['CR-291']['sha256'] == trace_hash and proofs['KIT-291']['sha256'] == kit_hash, 'proofs')
for record in records['records'] + records['drills']:
    check(proofs[record['id']]['sha256'] == canonical_hash(dict(context=form['context'], record=record)),
          record['id'])
check(form['deviations'] == [dict(id='OBS-01', item='EXIT', state='resolved',
                                  resolution=proofs['FIX-01'])], 'deviation')
run = next(d for d in records['drills'] if d['id'] == form['drillId'])
check(run['external'] and run['point'] <= run['outage'] <= run['restored'] <= run['verified'], 'run')
recovery = dict(drillId=run['id'], rtoSeconds=run['verified'] - run['outage'],
                rpoSeconds=run['outage'] - run['point'],
                imageMatches=(run['restoredTraceSha256'], run['restoredKitSha256']) == (trace_hash, kit_hash))
check(recovery == dict(drillId='DR-01', rtoSeconds=1080, rpoSeconds=120, imageMatches=True), 'restore')
rows = []
for rule, item in zip(rules['items'], form['items'], strict=True):
    restore = rule['id'] == 'RESTORE'
    proof = proofs[run['id'] if restore else rule['evidenceId']]
    expected = {k: v for k, v in rule.items() if k != 'evidenceId'}
    check(item == dict(expected, status='checked', evidence=proof), rule['id'])
    rows.append(dict(id=rule['id'], ok=True, expected=proof, findings=[], recovery=recovery if restore else None))
check(len(rows) == 6, 'items')
report = dict(version=1, purpose='rehearsal-only', operatingApproval=None, license=None,
              independentSignature=None, ok=True, profile=rules['profile'], planSha256=canonical_hash(rules),
              kitPairs=len(pairs), targets=rules['targets'], complete=len(rows), required=len(rules['items']),
              rows=rows, recovery=recovery, findings=[], inputSha256=digest(files['pilot-handoff.json']))
check((json.dumps(report, ensure_ascii=False, indent=2) + '\n').encode() == files[names[-1]], 'report bytes')
print('CR-291 · 12 files · 7 controls · 6 items · report and separate digest match')
