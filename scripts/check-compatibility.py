"""Second reader for the three synthetic A2L.06 inventories. No customer files."""
import hashlib
import json
from pathlib import Path
import runpy
import sys
from collections import Counter

root = Path(__file__).resolve().parents[1]
samples = root / 'examples'
fixture = samples / 'a2l-compatibility'
image = runpy.run_path(str(root / 'scripts' / 'read-exchange.py'))['image']
curve = samples / 'a2l-dynamic' / 'indirect.s19'
data = image(curve.read_bytes(), False)


def little(at, n):
    return int.from_bytes(bytes(data[at + i] for i in range(n)), 'little')


def indexed(key, count, address, size, line, status='writable'):
    return [(f'{key}[{i}]', address + size * i, line, status) for i in range(count)]


# The count byte and pointers come from the image. Four is the capacity.
n = data[0x2000]
x, values = little(0x2002, 2), little(0x2008, 4)
assert (n, x, values) == (3, 0x2040, 0x2080)
assert [little(values + i * 2, 2) for i in range(n)] == [100, 200, 300]
assert [little(x + i * 2, 2) for i in range(n)] == [1000, 2000, 3000]

# Fixture-specific expected outcomes, independent of both JSON and TypeScript.
cases = {
    'mixed': ([fixture / 'mixed.a2l'], [
        ('Trim', 'VAL_BLK', 8, 'writable', indexed('Trim', 3, 0x100, 1, 8)),
        ('Flow', 'VAL_BLK', 9, 'readOnly', indexed('Flow', 2, 0x103, 1, 9, 'readOnly')),
        ('Offset', 'VALUE', 10, 'rejected', [('Offset', 0x105, 10, 'rejected')]),
    ]),
    'torque': ([samples / 'a2l-std' / 'torque.a2l'], [
        ('Torque', 'MAP', 14, 'writable',
         indexed('Torque', 3 * 2, 0xFFF8 + 3 * 2 + 2, 2, 14)
         + indexed('Torque.X', 3, 0xFFF8, 2, 15)
         + indexed('Torque.Y', 2, 0xFFF8 + 3 * 2, 1, 16)),
    ]),
    'indirect': ([curve.with_suffix('.a2l'), curve], [
        ('Torque', 'CURVE', 15, 'writable',
         indexed('Torque', n, values, 2, 15) + indexed('Torque.X', n, x, 2, 16)),
    ]),
}


def counts(classes):
    total = Counter(classes)
    return dict(total=sum(total.values()), writable=total['writable'],
                readOnly=total['readOnly'], rejected=total['rejected'])


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def validate(key, paths, expected, report):
    path = fixture / (key + '.reference.json')
    reference = json.loads(path.read_bytes())
    for item in [reference] + ([report] if report is not None else []):
        assert item['profile'] == 'A2L.06/1' and item['module'] == 'ECU'
        assert item['sources'] == [dict(path=p.name, sha256=digest(p)) for p in paths]
        rows = item['objects'] if item is reference else item['rows']
        assert len(rows) == len(expected)
        lines = paths[0].read_text(encoding='utf8').splitlines()
        for row, (name, kind, line, status, cells) in zip(rows, expected):
            assert row['path'] == paths[0].name and row['line'] == line
            assert lines[line - 1].split()[2] == name
            assert (row['name'], row['kind'], row['status']) == (name, kind, status)
            assert [(c['key'], c['addr'], c['line'], c['status']) for c in row['cells']] == cells
    objects = counts(r[3] for r in expected)
    cells = counts(c[3] for r in expected for c in r[4])
    if report is not None:
        assert report['coverage'] == 'matched' and report['stopped'] is False
        assert report['referenceSha256'] == digest(path)
        assert report['objects'] == objects and report['cells'] == cells
        for label, totals in [('objects', objects), ('cells', cells)]:
            assert report['percentages'][label] == totals['writable'] * 1000 // totals['total'] / 10
    print(key, objects['total'], 'objects', cells['total'], 'cells')


if __name__ == '__main__':
    reports = json.load(sys.stdin) if sys.argv[1:] == ['--stdin'] else None
    if reports is not None:
        assert set(reports) == set(cases)
    for name, (files, rows) in cases.items():
        validate(name, files, rows, reports[name] if reports is not None else None)
