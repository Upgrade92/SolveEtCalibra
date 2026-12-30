"""Second reader for the two public E7.2a fixtures only. No project inputs."""
import hashlib
import json
from pathlib import Path
import runpy
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
read_image = runpy.run_path(str(ROOT / 'scripts/read-exchange.py'))['image']
stages = ['order', 'build', 'a2l', 'delta', 'readback', 'bench', 'vehicle']


def sha(data):
    return hashlib.sha256(data).hexdigest()


def digest(record):
    # All numbers in these two reference records are integers.
    return sha(json.dumps(record, sort_keys=True, separators=(',', ':'),
                          ensure_ascii=False).encode())


def check(name, vehicles, key, address, width, expected, display, unit):
    folder = ROOT / 'examples/e7/plans' / name
    plan_bytes, source_bytes = [(folder / f).read_bytes() for f in ('plan.json', 'sources.json')]
    assert sha(plan_bytes) == (folder / 'plan.sha256').read_text().strip()
    plan, sources = json.loads(plan_bytes), json.loads(source_bytes)
    assert plan['projectId'].lower() == name
    assert all(plan[k] == sources[k] for k in ('tenantId', 'projectId', 'planId', 'planVersion'))
    refs = {(r['kind'], r['id'], r['version']): r['sha256'] for r in plan['requirements']}
    records = {digest(r): r for r in sources['records']}
    assert len(records) == len(sources['records']) == len(refs) == len(plan['requirements']) == 6 + len(vehicles)
    for pin, row in records.items():
        assert pin == refs[row['kind'], row['id'], row['version']]
        assert all(row[k] == plan[k] for k in ('tenantId', 'projectId'))
    # Start at the vehicles, independent of the order in either file.
    routes = []
    for vehicle in vehicles:
        end, = [h for h, row in records.items() if row['kind'] == 'vehicle' and row['id'] == vehicle]
        route = [end]
        for _ in range(6):
            route.insert(0, records[route[0]]['parentSha256'])
        assert [records[h]['kind'] for h in route] == stages
        routes.append(route)
    assert {h for route in routes for h in route} == set(records)
    order, build, a2l, delta, back, bench = [records[h] for h in routes[0][:-1]]
    data = {k: v.encode() for k, v in sources['originals'].items()}
    assert build['softwareSha256'] == sha(data['software'])
    assert a2l['a2lSha256'] == build['a2lSha256'] == sha(data['a2l'])
    assert delta['baselineSha256'] == sha(data['baseline'])
    assert delta['imageSha256'] == sha(data['image'])
    revision = digest(dict(tenantId=plan['tenantId'], projectId=plan['projectId'],
                           buildSha256=routes[0][1], imageSha256=sha(data['image'])))
    assert revision == delta['revision'] == bench['document']['revision']
    assert bench['id'] == bench['document']['id'] == 'BENCH-02'
    assert bench['document']['policy'] == digest(plan['policy'])
    assert bench['document']['date'] <= plan['asOf'] <= bench['document']['until']
    assert bench['document']['result'] == 'pass'
    for route in routes:
        vehicle = records[route[-1]]
        assert revision == vehicle['revision'] and vehicle['stand'] == delta['to'] == order['to']
        assert all(vehicle[k] == build[k] for k in ('xcu', 'hardware', 'softwareId', 'rxswin'))
    definition, receipt, capture = [json.loads(data[k]) for k in ('readbackPlan', 'receipt', 'capture')]
    assert back['planSha256'] == sha(data['readbackPlan']) == receipt['planSha256'] == capture['planSha256']
    assert sha(data['handoff']) == receipt['handoffSha256'] == definition['handoffSha256']
    assert sha(data['receipt']) == back['receiptSha256']
    assert sha(data['capture']) == back['captureSha256'] == receipt['captureSha256']
    assert definition['project'] == receipt['project'] == plan['projectId']
    # Read both images directly. Compare every byte, including neighbours.
    before, after = [read_image(data[k], name == 'boreal') for k in ('baseline', 'image')]
    assert before.keys() == after.keys()
    assert {a for a in before if before[a] != after[a]} == {address + width - 1}
    pair = [int.from_bytes(bytes(m[address+i] for i in range(width)), 'big') for m in (before, after)]
    assert pair == expected
    assert delta['changes'] == [dict(key=key, unit=unit, fromRaw=pair[0], toRaw=pair[1])]
    assert display == (pair if name == 'boreal' else [n*n/100 for n in pair])
    observed, = [item for item in capture['values'] if item['key'] == key]
    assert (observed['address'], observed['raw'], observed['physical'], observed['unit']) == (
        address, str(pair[1]), str(display[1]), unit)
    # ElementTree ignores the private processing instruction.
    xml = ET.fromstring(data['handoff'])
    instance, = [s for s in xml.iter('SW-INSTANCE') if s.findtext('SHORT-NAME') == key.split('[')[0]]
    visible = [float(v.text) for v in instance.find('SW-VALUE-CONT/SW-VALUES-PHYS').iter('V')]
    assert visible[4 if name == 'boreal' else 0] == display[1]
    result = dict(version=1, profile='E7.2a/1', fieldAcceptance='open', ok=True,
                  hashes=dict(plan=sha(plan_bytes), sources=sha(source_bytes)), checked=len(records),
                  vehicles=len(routes), cells=len(capture['values']), routes=routes)
    if len(sys.argv) > 1:
        assert result == json.loads((Path(sys.argv[1]) / (name + '.json')).read_bytes())
    print(name, vehicles, key, pair, display, unit, 'OK')
    return bench


north = check('boreal', ['V-17A', 'V-17B'], 'Torque[4]', 0x10008, 2, [280, 300], [280, 300], 'Nm')
south = check('solstice', ['P-08'], 'PumpFlow', 0x3000, 1, [120, 150], [144, 225], 'l/h')
assert north['id'] == south['id'] and north['version'] == south['version']
assert north['projectId'] != south['projectId'] and digest(north) != digest(south)
print('BENCH-02 belongs to distinct projects and revisions')
