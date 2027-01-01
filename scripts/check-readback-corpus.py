"""Independent check of the public RC-31 pair only, with Python's standard library."""
from hashlib import sha256
import json
from pathlib import Path
import runpy
from xml.etree import ElementTree

scripts = Path(__file__).resolve().parent
root = scripts.parent / 'examples/e7/readback-corpus'
files = root / 'files'


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def curve():
    # The indirect layout uses a byte count and two little-endian pointers.
    memory = {}
    for line in (files / '02.s19').read_text().splitlines():
        record = bytes.fromhex(line[2:])
        assert len(record) == record[0] + 1 and sum(record) % 256 == 255
        if line.startswith('S1'):
            start = int.from_bytes(record[1:3], 'big')
            for addr, value in enumerate(record[3:-1], start):
                assert addr not in memory
                memory[addr] = value

    def word(addr, size=2):
        return int.from_bytes(bytes(memory[i] for i in range(addr, addr + size)), 'little')

    count = memory[0x2000]
    axis, data = word(0x2002), word(0x2008, 4)
    assert (count, axis, data) == (3, 0x2040, 0x2080)
    node = ElementTree.parse(files / '02.cdfx').find('.//SW-INSTANCE')
    assert node.findtext('SHORT-NAME') == 'Torque'
    rows = {}
    for start, key, label, unit, element in [
        (axis, 'Torque.X', 'RPM', 'rpm', './/SW-AXIS-CONT'),
        (data, 'Torque', 'TQ', 'Nm', 'SW-VALUE-CONT'),
    ]:
        block = node.find(element)
        assert block.findtext('UNIT-DISPLAY-NAME') == unit
        values = [v.text for v in block.findall('SW-VALUES-PHYS/V')]
        assert len(values) == count
        for i, value in enumerate(values):
            address = start + i * 2
            assert value == str(word(address))
            name = f'{key}[{i}]'
            axes = [] if start == axis else [dict(input='Engine', ref=f'Torque.X[{i}]',
                                                  unit='rpm', value=str(word(axis + 2*i)))]
            rows[name] = dict(key=name, target=f'{label}[{i}]', address=address, axes=axes,
                              raw=value, physical=value, indices=[i], unit=unit,
                              quality='checked', attributes={})
    return rows


first = runpy.run_path(str(scripts / 'check-readback.py'))
third = runpy.run_path(str(scripts / 'check-image-readback.py'))
expected = [first['expected'], curve(), third['values']]
assert (root / 'corpus.sha256').read_text().strip() == digest(files / 'corpus.json')
corpus = read(files / 'corpus.json')
runs = corpus['runs']
assert len(runs) == len({r['a2lSha256'] for r in runs}) == len({r['run'] for r in runs}) == 3
assert corpus['total'] == sum(len(e) for e in expected) == 31
assert corpus['tool'] == dict(name='LAB', version='2.0.0', configuration='Unified-1')
for shifted in (False, True):
    errors = []
    for i, (entry, reference) in enumerate(zip(runs, expected), 1):
        prefix = f'{i:02}.'
        plan = read(files / (prefix + 'plan.json'))
        assert plan['tool'] == corpus['tool']
        assert entry['cells'] == len(plan['cells']) == len(reference)
        assert entry['a2lSha256'] == plan['a2lSha256'] == digest(files / (prefix + 'a2l'))
        if i < 3:
            assert plan['imageSha256'] == digest(files / (prefix + plan['imageFormat']))
            assert plan['handoffSha256'] == digest(files / (prefix + 'cdfx'))
        else:
            assert plan['imageBlocks'] == [digest(files / '03.bin')]
            assert plan['mapSha256'] == digest(files / '03.map.json')
        if i in (1, 3):
            original = (first if i == 1 else third)['plan']
            assert plan == dict(original, tool=corpus['tool'], frozenAt=plan['frozenAt'])
        folder = root / 'shift' if shifted and i == 3 else files
        receipt = read(folder / (prefix + 'receipt.json'))
        capture = read(folder / (prefix + 'capture.json'))
        assert receipt['captureSha256'] == digest(folder / (prefix + 'capture.json'))
        assert digest(files / (prefix + 'plan.json')) == entry['planSha256']
        assert entry['planSha256'] == capture['planSha256'] == receipt['planSha256']
        assert entry['run'] == plan['run'] == receipt['run'] == capture['run']
        assert plan['frozenAt'] <= corpus['frozenAt'] < receipt['readAt']
        assert receipt['readBy'] != plan['preparedBy']
        assert (capture if i == 3 else receipt)['tool'] == corpus['tool']
        values = {row['key']: row for row in capture['values']}
        assert len(values) == len(capture['values']) and values.keys() == reference.keys()
        errors.extend((i, k) for k in reference if values[k] != reference[k])
    assert errors == ([(3, 'Torque[4]')] if shifted else [])
print('RC-31 synthetic LAB corpus · 31/31, 30/31 · field acceptance open')
