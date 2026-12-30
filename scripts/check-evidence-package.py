"""Second reader for the public E7.2b fixture. No JS or workspace database."""
import hashlib
import json
from pathlib import Path
import runpy
import sys

root = Path(__file__).resolve().parents[1]
folder = root / 'examples/e7/packages/boreal'
current = root / 'examples/e7/plans/boreal'
read_image = runpy.run_path(str(root / 'scripts/read-exchange.py'))['image']


def sha(data):
    return hashlib.sha256(data).hexdigest()


def digest(value):
    # The fixture contains integers, ASCII field names and UTF-8 strings.
    return sha(json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode())


def read(path):
    return json.loads(path.read_bytes())


agreement = read(folder / 'agreement.json')
scope = agreement['scope']
assert scope['projectId'] == 'Boreal' and scope['tenantId'] == 'North'
assert scope['purpose'] == 'evidence-review' and scope['recipient'] == 'QA-South'
assert len(agreement['plans']) == 2
raw = [path.read_bytes() for path in (folder / 'previous.plan.json', folder / 'previous.sources.json',
                                     current / 'plan.json', current / 'sources.json', folder / 'decisions.json')]
names = ['01.plan.json', '01.sources.json', '02.plan.json', '02.sources.json', 'decisions.json']
manifest = [dict(name=n, version=v, sha256=sha(d), size=len(d))
            for n, d, v in zip(names, raw, [1, 1, 2, 2, 1])]
body = dict(format='solve-et-calibra/evidence-package/1', scope=scope, manifest=manifest)
files = [dict(name=n, text=d.decode()) for n, d in zip(names, raw)]
package = dict(**body, manifestSha256=digest(body), files=files)
assert len(sys.argv) in (1, 4)
if len(sys.argv) == 4:
    # Only accept a byte-equivalent set of originals before reading embedded evidence.
    actual = read(Path(sys.argv[1]))
    assert actual == package
    raw = [f['text'].encode() for f in actual['files']]
assert sha(raw[-1]) == agreement['decisionsSha256']
decisions = json.loads(raw[-1])
assert decisions['scope'] == scope
reviews = {digest(row): row for row in decisions['checks']}
assert len(reviews) == 2 and len(decisions['releases']) == 3
plans, nodes, cells = {}, {}, 0
for index, expected in enumerate(agreement['plans']):
    definition, data = raw[index*2:index*2+2]
    assert (sha(definition), sha(data)) == (expected['planSha256'], expected['sourcesSha256'])
    plan, src = json.loads(definition), json.loads(data)
    plans[sha(definition)] = plan
    for field in ('projectId', 'tenantId'):
        assert plan[field] == src[field] == scope[field]
    for field in ('planId', 'planVersion'):
        assert plan[field] == src[field] == expected[field]
    records = {digest(r): r for r in src['records']}
    assert len(records) == len(src['records']) == len(plan['requirements'])
    assert set(records) == {ref['sha256'] for ref in plan['requirements']}
    nodes[sha(definition)] = records
    originals = src['originals']
    before, after = [read_image(originals[k].encode(), True) for k in ('baseline', 'image')]
    assert set(before) == set(after) == set(range(0xfff8, 0x1000c))
    assert {a for a in after if after[a] != before[a]} == {0x10009}
    pair = [m[0x10008] * 256 + m[0x10009] for m in (before, after)]
    assert pair == [[260, 280], [280, 300]][index]
    capture = json.loads(originals['capture'])['values']
    assert len(capture) == 11
    cells += len(capture)

notice = read(folder / 'revocation.json')
assert sha((folder / 'revocation.json').read_bytes()) == (folder / 'revocation.sha256').read_text().strip()
assert notice['revokedAt'] > scope['closedAt']
assert all(notice[k] == scope[k] for k in ('tenantId', 'projectId'))
history = []
# Walk back from each approval through its check and vehicle to the report
# and order. The expected impact below is fixed separately from this traversal.
for release in decisions['releases']:
    review = reviews[release['checkSha256']]
    plan = plans[review['planSha256']]
    by_hash = nodes[review['planSha256']]
    assert review['checkedAt'] < release['releasedAt'] <= scope['closedAt']
    assert review['verdict'] == 'pass' and release['decision'] == 'released'
    assert review['reviewer'] != release['authority']
    route = [by_hash[release['vehicleSha256']]]
    for _ in range(6):
        route.append(by_hash[route[-1]['parentSha256']])
    assert [r['kind'] for r in route] == ['vehicle', 'bench', 'readback', 'delta', 'a2l', 'build', 'order']
    vehicle, bench, _, delta, _, _, order = route
    assert digest(order) == review['orderSha256'] and digest(bench) == review['reportSha256']
    assert review['revision'] == vehicle['revision'] == delta['revision'] == bench['document']['revision']
    history.append(dict(plan=plan['planId'], planVersion=plan['planVersion'], planSha256=review['planSha256'],
                        vehicle=vehicle['id'], vehicleVersion=vehicle['version'], vehicleSha256=digest(vehicle),
                        order=order['id'], orderVersion=order['version'], orderSha256=digest(order),
                        report=bench['id'], reportVersion=bench['version'], reportSha256=digest(bench),
                        revision=vehicle['revision'], check=review['id'], checkVersion=review['version'],
                        checkSha256=digest(review), reviewer=review['reviewer'], checkedAt=review['checkedAt'],
                        release=release['id'], releaseVersion=release['version'], releaseSha256=digest(release),
                        authority=release['authority'], releasedAt=release['releasedAt'], decision=release['decision']))


def group(hit):
    batch = [h for h in history if (h['reportSha256'] == notice['reportSha256']) == hit]
    if hit:
        assert all((h['revision'], h['report'], h['reportVersion']) ==
                   (notice['revision'], notice['reportId'], notice['reportVersion']) for h in batch)
    return {k + 's': sorted({h[k] for h in batch}) for k in ('vehicle', 'order', 'check', 'release')}


affected, excluded = group(True), group(False)
assert affected == dict(vehicles=['V-17A', 'V-17B'], orders=['WO-17'], checks=['QA-17'], releases=['REL-17A', 'REL-17B'])
assert excluded == dict(vehicles=['V-16'], orders=['WO-16'], checks=['QA-16'], releases=['REL-16'])
if len(sys.argv) == 4:
    past, now = read(Path(sys.argv[2])), read(Path(sys.argv[3]))
    for report in (past, now):
        assert report['history'] == history and report['historySha256'] == digest(history)
        assert report['manifestSha256'] == digest(body) and report['cells'] == cells
        assert report['hashes']['package'] == sha(Path(sys.argv[1]).read_bytes())
        assert report['fieldAcceptance'] == 'open'
    assert past['ok'] and 'impact' not in past
    assert not now['ok'] and now['issue']['code'] == 'REVOKED'
    assert now['impact'] == dict(notice=notice, affected=affected, excluded=excluded)
print('E7.2b · 5 files, 22 cells, historical decisions', digest(history))
print('Recheck', affected, 'unaffected', excluded)
