"""Second reader for the public IR-42 fixture only. No application or vendor libraries."""
from hashlib import sha256
import json
from pathlib import Path
from struct import unpack_from


root = Path(__file__).resolve().parents[1] / 'examples'
bench = root / 'e7/image-readback'
source = root / 'partial-image'
image = (source / 'orion.bin').read_bytes()
plan_bytes = (bench / 'plan.json').read_bytes()
plan = json.loads(plan_bytes)
pin = sha256(plan_bytes).hexdigest()
assert pin == (bench / 'plan.sha256').read_text().strip()
assert len(image) == plan['imageBytes'] == 48
assert plan['imageBlocks'] == [sha256(image).hexdigest()]
assert plan['a2lSha256'] == sha256((source / 'orion.a2l').read_bytes()).hexdigest()
assert plan['mapSha256'] == sha256((source / 'orion.bin.map.json').read_bytes()).hexdigest()
assert image[4:13] == b'ORION-W2\x00' and plan['target'] == 'ORION-W2'

# The layout is fixed independently of the mapping, plan and returned values.
expected = {}
values = {}


def cell(key, address, raw, unit, size=2, factor=1, indices=(), axes=(), mask=None):
    expected[key] = dict(key=key, address=address, size=size, bitMask=mask,
                         unit=unit, indices=list(indices), axes=list(axes))
    values[key] = dict(expected[key], raw=str(raw), physical=str(raw * factor))


cell('IdleSpeed', 0xfff2, unpack_from('<H', image, 18)[0], 'rpm')
x = unpack_from('>3H', image, 21)
y = unpack_from('bb', image, 27)
for i, word in enumerate(x):
    cell(f'Torque.X[{i}]', 0xfff8 + 2*i, word, 'rpm', factor=10, indices=[i])
for i, byte in enumerate(y):
    cell(f'Torque.Y[{i}]', 0xfffe + i, byte, '°C', size=1, indices=[i])
for i, word in enumerate(unpack_from('>6H', image, 29)):
    b, a = divmod(i, 3)
    cell(f'Torque[{i}]', 0x10000 + 2*i, word, 'Nm', indices=[a, b], axes=[
        dict(input='Engine', ref=f'Torque.X[{a}]', value=str(10*x[a]), unit='rpm'),
        dict(input='Air', ref=f'Torque.Y[{b}]', value=str(y[b]), unit='°C'),
    ])
flags = unpack_from('>H', image, 45)[0]
cell('FanDuty', 0x10010, (flags >> 3) & 7, '%', factor=10, mask='0x0038')
cell('HeatLevel', 0x10010, (flags >> 8) & 7, '', mask='0x0700')
assert len(plan['cells']) == len(expected) == 14
assert {row['key']: row for row in plan['cells']} == expected

for prefix in ('', 'shift.'):
    data = (bench / (prefix + 'capture.json')).read_bytes()
    capture = json.loads(data)
    receipt = json.loads((bench / (prefix + 'receipt.json')).read_bytes())
    assert receipt['planSha256'] == capture['planSha256'] == pin
    assert receipt['captureSha256'] == sha256(data).hexdigest()
    assert receipt['run'] == plan['run'] and receipt['method'] == 'separate-export'
    assert receipt['readAt'] == capture['readAt'] > plan['frozenAt']
    assert receipt['readBy'] == capture['readBy'] != plan['preparedBy']
    for k in plan.keys() - {'format', 'preparedBy', 'frozenAt', 'cells'}:
        assert capture[k] == plan[k]
    rows = {row['key']: row for row in capture['values']}
    assert len(capture['values']) == 14 and rows.keys() == values.keys()
    if prefix:
        assert rows['Torque[4]']['axes'][0]['value'] == '2000'
        assert values['Torque[4]']['axes'][0]['value'] == '1500'
        rows['Torque[4]']['axes'][0]['value'] = '1500'
    assert rows == values
print('IR-42 synthetic BIN reference · 14/14, 13/14 (axes) · field acceptance open')
