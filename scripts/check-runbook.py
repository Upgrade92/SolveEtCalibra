"""Independent reconstruction for the published INC-291 fixture only."""
import json
import subprocess
import sys
from hashlib import sha256
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / 'contracts/e8'
DATA = ROOT / 'examples/e8'
PIN = '08f141de63715cbd7f5c25dc844a050d4ed6775693c31491a3b24cf6e181b322'


def require(valid, label):
    if not valid:
        raise ValueError(label)


def unique(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs), 'duplicate property')
    return result


def read(raw):
    return json.loads(raw.decode('utf-8'), object_pairs_hook=unique)


def digest(content):
    return sha256(content).hexdigest()


# Reconstruct the original archive and handoff report without the TypeScript reader.
subprocess.run([sys.executable, str(ROOT / 'scripts/check-archive.py')], check=True, stdout=sys.stderr)
raw = (DATA / 'pilot-runbook.json').read_bytes()
require(len(raw) <= 256 * 1024, 'size')
protocol = read(raw)
schema = read((CONFIG / 'pilot-runbook.schema.json').read_bytes())
Draft202012Validator.check_schema(schema)
Draft202012Validator(schema).validate(protocol)
plan = read((CONFIG / 'runbook-plan.json').read_bytes())
canonical = json.dumps(plan, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()
require(digest(canonical) == PIN == protocol['planSha256'], 'plan')
archive_bytes = protocol['archive'].encode()
require(archive_bytes == (DATA / 'pilot-archive.json').read_bytes(), 'wrong archive')
require(digest(archive_bytes) == plan['archiveSha256'], 'receipt')
archive = read(archive_bytes)
require(protocol['context'] == plan['context'] == archive['context'], 'order')
require(protocol['profile'] == plan['profile'] and protocol['incidentId'] == plan['incidentId'], 'incident')
files = {item['name']: item['text'].encode() for item in archive['files']}
records = read(files['handoff-records.json'])
drill = next(row for row in records['drills'] if row['id'] == plan['drillId'])
require(drill['id'] == read(files['pilot-handoff.json'])['drillId'], 'recovery')
events = protocol['events']
require(len(events) == 6, 'length')
for event, definition in zip(events, plan['steps'], strict=True):
    require({k: event[k] for k in definition} == definition, 'role, recipient or version')
times = [e['at'] for e in events]
require(all(type(t) is int for t in times) and all(a < b for a, b in zip(times, times[1:])), 'time')
point, failure, stop, escalation, restored, verified = times
for name, value in zip(('point', 'outage', 'restored', 'verified'), (point, failure, restored, verified)):
    require(drill[name] == value, 'inconsistent clock')
elapsed = dict(stopSeconds=stop - failure, escalateSeconds=escalation - failure,
               rtoSeconds=verified - failure, rpoSeconds=failure - point)
require(all(seconds <= plan['limits'][key] for key, seconds in elapsed.items()), 'deadline')
require(elapsed == dict(stopSeconds=45, escalateSeconds=120, rtoSeconds=1080, rpoSeconds=120),
        'unexpected reference times')
context = archive['context']
for i, event in enumerate(events):
    expected = None
    if i in (0, 5):
        expected = dict(when=event['kind'], at=event['at'], incidentId=plan['incidentId'],
                        orderId=context['orderId'], orderVersion=context['orderVersion'],
                        version=context['toolVersion'], archiveSha256=digest(archive_bytes),
                        traceSha256=digest(files['trace.json']), kitSha256=digest(files['qualification-kit.json']))
    require(event['evidence'] == expected, 'snapshot')

result = dict(version=1, purpose='rehearsal-only', operatingApproval=None, license=None,
              independentSignature=None, ok=True, inputSha256=digest(raw), planSha256=PIN,
              incidentId=plan['incidentId'], orderId=context['orderId'], orderVersion=context['orderVersion'],
              drillId=drill['id'], archiveSha256=digest(archive_bytes), completed=len(events), elapsed=elapsed,
              restoredVersion=events[-1]['version'])
print(json.dumps(result, separators=(',', ':')))
