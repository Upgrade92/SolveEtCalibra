"""Independent reader for the public E7.1a pair. No vendor software or JS parser."""
import hashlib
import json
from pathlib import Path
import runpy
import sys
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
folder = root / 'examples/e7/readback'
bench = root / 'examples/a2l-std'
plan = json.loads((folder / 'plan.json').read_bytes())
read_image = runpy.run_path(str(root / 'scripts/read-exchange.py'))['image']


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


hashes = dict(plan=sha(folder / 'plan.json'), a2l=sha(bench / 'torque.a2l'),
              image=sha(bench / 'torque.hex'), handoff=sha(folder / 'transfer.cdfx'))
assert hashes['plan'] == (folder / 'plan.sha256').read_text().strip()
assert all(hashes[k] == plan[k + 'Sha256'] for k in ('a2l', 'image', 'handoff'))
assert plan['tool'] == dict(name='LAB', version='1.0.0', configuration='Embedded-BE.1')
assert (plan['module'], plan['xcu'], plan['run']) == ('ECU', 'ECM_01', 'RB-17')
# Compute raw codes directly from the independent byte map, including the
# signed temperature at 0xFFFE. ElementTree skips processing instructions.
data = read_image((bench / 'torque.hex').read_bytes(), True)
assert set(data) == set(range(0xfff8, 0x1000c))
xml = ET.parse(folder / 'transfer.cdfx')
instance, = xml.findall('.//SW-INSTANCE')
assert instance.findtext('SHORT-NAME') == 'Torque'
axis_x, axis_y = instance.findall('SW-AXIS-CONTS/SW-AXIS-CONT')
values = instance.find('SW-VALUE-CONT')
assert [v.text for v in values.findall('SW-ARRAYSIZE/V')] == ['3', '2']


def numbers(node):
    return [int(v.text) for v in node.iter('V')]


def read(address, size):
    word = bytes(data[address + i] for i in range(size))
    return int.from_bytes(word, 'big', signed=size == 1)


x = [10 * read(0xfff8 + 2 * i, 2) for i in range(3)]
y = [read(0xfffe + j, 1) for j in range(2)]
torque = [read(0x10000 + 2 * i, 2) for i in range(6)]
assert x == numbers(axis_x) == [1000, 1500, 2000]
assert y == numbers(axis_y) == [-20, 30]
assert [numbers(v) for v in values.findall('SW-VALUES-PHYS/VG')] == [torque[:3], torque[3:]]
assert [node.findtext('UNIT-DISPLAY-NAME') for node in (axis_x, axis_y, values)] == ['rpm', '°C', 'Nm']
expected = {}


def add(key, target, at, size, physical, unit, indices, axes):
    critical = key == 'Torque[4]'
    expected[key] = dict(key=key, target=target, raw=str(read(at, size)), address=at,
                         physical=str(physical), unit=unit, indices=indices, axes=axes,
                         quality='critical' if critical else 'checked',
                         attributes=dict(Comment='Cold start', Process='RB-17') if critical else {})


for i, speed in enumerate(x):
    add(f'Torque.X[{i}]', f'RPM[{i}]', 0xfff8 + 2*i, 2, speed, 'rpm', [i], [])
for j, temp in enumerate(y):
    add(f'Torque.Y[{j}]', f'TEMP[{j}]', 0xfffe + j, 1, temp, '°C', [j], [])
for j, temp in enumerate(y):
    for i, speed in enumerate(x):
        k = 3*j + i
        add(f'Torque[{k}]', f'TQ[{i},{j}]', 0x10000 + 2*k, 2, torque[k], 'Nm', [i, j], [
            dict(input='Engine', ref=f'Torque.X[{i}]', unit='rpm', value=str(speed)),
            dict(input='Air', ref=f'Torque.Y[{j}]', unit='°C', value=str(temp))])

assert plan['cells'] == [{k: row[k] for k in ('key', 'target', 'quality', 'attributes')}
                        for row in expected.values()]
reports = json.load(sys.stdin) if '--stdin' in sys.argv else None
for case, prefix in enumerate(['', 'swapped.']):
    receipt_file = folder / (prefix + 'receipt.json')
    capture_file = folder / (prefix + 'capture.json')
    receipt = json.loads(receipt_file.read_bytes())
    hashes.update(receipt=sha(receipt_file), capture=sha(capture_file))
    for k in ('tool', 'module', 'xcu', 'scope', 'run', 'project'):
        assert receipt[k] == plan[k]
    for k in ('plan', 'handoff', 'capture'):
        assert receipt[k + 'Sha256'] == hashes[k]
    assert receipt['readBy'] != plan['preparedBy'] and receipt['readAt'] > plan['frozenAt']
    capture = json.loads(capture_file.read_bytes())
    assert capture['run'] == plan['run'] and capture['planSha256'] == hashes['plan']
    rows = capture['values']
    by_key = {row['key']: row for row in rows}
    assert len(rows) == len(by_key) == len(expected) == 11
    errors = [k for k in expected if by_key[k] != expected[k]]
    assert errors == (['Torque[4]'] if prefix else [])
    if prefix:
        reversed_axes = by_key['Torque[4]']['axes'][::-1]
        assert dict(by_key['Torque[4]'], axes=reversed_axes) == expected['Torque[4]']
    if reports is not None:
        report = reports[case]
        assert report['hashes'] == hashes and report['fieldAcceptance'] == 'open'
        assert report['total'] == 11 and report['checked'] == 11 - len(errors)
        assert report['ok'] == (not errors)
        if errors:
            assert report['issue'] == dict(field='axes', code='AXES', position=10)
    print(capture_file.name, 11 - len(errors), 'of 11 match', errors)
