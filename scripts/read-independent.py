"""E7.2c blind reader. Python standard library only, no reference or JS input."""
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

LIMIT = 256 * 1024
PREFIX = 'solve-et-calibra/'
METHOD = 'python-stdlib/1'


class Stop(Exception):
    pass


def require(condition, code):
    if not condition:
        raise Stop(code)


def unique(pairs):
    obj = dict(pairs)
    require(len(obj) == len(pairs) and '__proto__' not in obj, 'INPUT')
    return obj


def reject_number(_):
    raise Stop('INPUT')


def parse(text):
    # Integer profile only. Reject floats rather than round a version or raw value.
    return json.loads(text, object_pairs_hook=unique, parse_float=reject_number,
                      parse_constant=reject_number)


def read(path):
    require(Path(path).is_file(), 'FILE')
    with open(path, 'rb') as stream:
        data = stream.read(LIMIT + 1)
    require(0 < len(data) <= LIMIT, 'SIZE')
    return data.decode('utf-8')


def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()


def digest(row):
    return sha(json.dumps(row, sort_keys=True, ensure_ascii=False, separators=(',', ':')))


def image(text):
    """Intel HEX with extended linear addresses, no hidden holes or overlaps."""
    base, data, ended = 0, {}, False
    for line in text.splitlines():
        require(not ended and re.fullmatch(r':[0-9A-Fa-f]{10,520}', line) and len(line) % 2, 'HEX')
        record = bytes.fromhex(line[1:])
        require(record[0] == len(record)-5 and sum(record) % 256 == 0, 'HEX')
        offset, kind, payload = int.from_bytes(record[1:3], 'big'), record[3], record[4:-1]
        if kind == 4:
            require(offset == 0 and len(payload) == 2, 'HEX')
            base = int.from_bytes(payload, 'big') << 16
        elif kind == 1:
            require(offset == 0 and not payload, 'HEX')
            ended = True
        else:
            require(kind == 0 and payload and offset + len(payload) <= 65536, 'HEX')
            for addr, value in enumerate(payload, base + offset):
                require(addr not in data, 'HEX')
                data[addr] = value
    require(ended and data, 'HEX')
    return data


def layout(text):
    """Match the whole declared profile. Never guess offsets for unknown layouts."""
    tokens = iter(re.findall(r'"[^"\r\n]*"|[^\s"]+', text))
    def take(pattern=r'[A-Za-z_][A-Za-z0-9_]*'):
        token = next(tokens, '')
        require(token and re.fullmatch(pattern, token), 'A2L')
        return token

    def quoted():
        return take(r'"[^"]*"')[1:-1]

    def word(pattern):
        for token in pattern.split():
            require(next(tokens, None) == token, 'A2L')

    def number():
        return int(take(r'-?\d{1,9}'))

    word('ASAP2_VERSION 1 71 /begin PROJECT')
    take()
    quoted()
    word('/begin MODULE')
    module = take()
    quoted()
    word('/begin MOD_COMMON')
    quoted()
    word('BYTE_ORDER MSB_FIRST /end MOD_COMMON /begin RECORD_LAYOUT')
    storage = take()
    word('FIX_NO_AXIS_PTS_X')
    nx = number()
    word('FIX_NO_AXIS_PTS_Y')
    ny = number()
    require(nx > 0 and ny > 0 and nx + ny + nx*ny <= 512, 'A2L')
    word('AXIS_PTS_X 1 UWORD INDEX_INCR DIRECT AXIS_PTS_Y 2 SBYTE INDEX_INCR DIRECT')
    word('FNC_VALUES 3 UWORD ROW_DIR DIRECT /end RECORD_LAYOUT')
    conversions = {}
    for _ in range(2):
        word('/begin COMPU_METHOD')
        name = take()
        quoted()
        word('LINEAR')
        quoted()
        unit = quoted()
        word('COEFFS_LINEAR')
        factor, offset = number(), number()
        require(factor and name not in conversions, 'A2L')
        conversions[name] = (factor, offset, unit)
        word('/end COMPU_METHOD')
    word('/begin CHARACTERISTIC')
    field = take()
    quoted()
    word('MAP')
    base = int(take(r'0[xX][a-fA-F0-9]{1,8}'), 16)
    word(storage + ' 0 NO_COMPU_METHOD')
    limits = (number(), number())
    word('PHYS_UNIT')
    unit = quoted()
    axes = []
    for count in (nx, ny):
        word('/begin AXIS_DESCR STD_AXIS')
        channel, conversion = take(), take()
        require(number() == count and conversion in conversions, 'A2L')
        axes.append((count, channel, conversions[conversion], number(), number()))
        word('/end AXIS_DESCR')
    word('/end CHARACTERISTIC /begin FUNCTION')
    take()
    quoted()
    word('/begin DEF_CHARACTERISTIC ' + field + ' /end DEF_CHARACTERISTIC /end FUNCTION')
    word('/end MODULE /end PROJECT')
    require(next(tokens, None) is None, 'A2L')
    return module, field, base, unit, limits, axes


def measure(originals):
    module, field, addr, unit, limits, axes = layout(originals['a2l'])
    before, after = [image(originals[k]) for k in ('baseline', 'image')]
    nx, ny = [a[0] for a in axes]
    end = addr + 2*nx + ny + 2*nx*ny
    require(before.keys() == after.keys() == set(range(addr, end)), 'HEX')
    cells = []

    def cell(key, width, pos, label, factor=1, offset=0, point=None):
        nonlocal addr
        def raw(memory):
            block = bytes(memory[i] for i in range(addr, addr + width))
            return int.from_bytes(block, 'big', signed=width == 1)
        value = raw(after)
        physical = factor * value + offset
        cells.append(dict(key=key, address=addr, before=str(raw(before)), raw=str(value),
                          physical=str(physical), unit=label, indices=pos, axes=point or []))
        addr += width
        return physical

    points = []
    for letter, width, (count, channel, (factor, offset, label), low, high) in zip('XY', (2, 1), axes):
        axis = []
        for i in range(count):
            key = f'{field}.{letter}[{i}]'
            value = cell(key, width, [i], label, factor, offset)
            require(low <= value <= high and (not axis or int(axis[-1]['value']) < value), 'A2L')
            axis.append(dict(input=channel, ref=key, unit=label, value=str(value)))
        points.append(axis)
    for y in range(ny):
        for x in range(nx):
            value = cell(f'{field}[{y*nx+x}]', 2, [x, y], unit,
                         point=[points[0][x], points[1][y]])
            require(limits[0] <= value <= limits[1], 'A2L')

    # Cross-check visible CDFX values and row boundaries. Ignore sec-data completely.
    text = originals['handoff']
    require('<!' not in text, 'CDFX')
    doc = ET.fromstring(text)
    require(doc.tag == 'MSRSW' and doc.findtext('SHORT-NAME') == module, 'CDFX')
    instances = list(doc.iter('SW-INSTANCE'))
    require(len(instances) == 1 and instances[0].findtext('SHORT-NAME') == field, 'CDFX')
    item = instances[0]
    values = item.find('SW-VALUE-CONT')
    require(item.findtext('CATEGORY') == 'MAP' and values.findtext('UNIT-DISPLAY-NAME') == unit, 'CDFX')
    require([v.text for v in values.find('SW-ARRAYSIZE')] == [str(nx), str(ny)], 'CDFX')
    groups = values.find('SW-VALUES-PHYS')
    require(len(groups) == ny, 'CDFX')
    for y, row in enumerate(groups):
        start = nx+ny+y*nx
        require(row.tag == 'VG' and all(v.tag == 'V' for v in row) and
                [v.text for v in row] == [c['physical'] for c in cells[start:start+nx]], 'CDFX')
    descriptions = item.findall('SW-AXIS-CONTS/SW-AXIS-CONT')
    require(len(descriptions) == 2, 'CDFX')
    for axis, point in zip(descriptions, points):
        require(axis.findtext('CATEGORY') == 'STD_AXIS' and
                axis.findtext('UNIT-DISPLAY-NAME') == point[0]['unit'] and
                [v.text for v in axis.find('SW-VALUES-PHYS')] == [p['value'] for p in point], 'CDFX')
    observed = parse(originals['capture'])['values']
    by_key = {c['key']: c for c in observed}
    require(len(cells) == len(observed) == len(by_key), 'CAPTURE')
    for c in cells:
        other = by_key.get(c['key'], {})
        require(all(digest(other.get(k)) == digest(v) for k, v in c.items() if k != 'before'), 'CAPTURE')
    return cells


def analyse(packet):
    scope, entries, manifest = packet['scope'], packet['files'], packet['manifest']
    total = len(entries)
    require(packet['format'] == PREFIX+'evidence-package/1' and total == len(manifest)
            and 5 <= total <= 17 and total % 2, 'PACKAGE')
    require(packet['manifestSha256'] == digest({k: packet[k] for k in ('format', 'scope', 'manifest')}), 'PACKAGE')
    names = [f'{n:02}.{kind}.json' for n in range(1, total//2 + 1)
             for kind in ('plan', 'sources')] + ['decisions.json']
    for name, file, row in zip(names, entries, manifest):
        require(row['name'] == file['name'] == name and row['size'] == len(file['text'].encode())
                and row['sha256'] == sha(file['text']), 'PACKAGE')
    decisions = parse(entries[-1]['text'])
    checks, releases = decisions['checks'], decisions['releases']
    require(decisions['scope'] == scope and len(checks) == total//2, 'HISTORY')
    plans, history = [], []
    for i in range(0, total-1, 2):
        plan, src = [parse(f['text']) for f in entries[i:i+2]]
        plan_hash = manifest[i]['sha256']
        require(all(plan[k] == src[k] == scope[k] for k in ('tenantId', 'projectId'))
                and all(plan[k] == src[k] for k in ('planId', 'planVersion')), 'PACKAGE')
        data = src['originals']
        cells = measure(data)
        plans.append(dict(id=plan['planId'], version=plan['planVersion'], cells=cells))
        rows = {digest(row): row for row in src['records']}
        refs = plan['requirements']
        require(len(rows) == len(src['records']) == len(refs)
                and set(rows) == {ref['sha256'] for ref in refs}, 'HISTORY')
        for ref in refs:
            row = rows[ref['sha256']]
            require(all(row[k] == ref[k] for k in ('kind', 'id', 'version'))
                    and all(row[k] == scope[k] for k in ('tenantId', 'projectId')), 'HISTORY')
        reached = set()
        for ref in refs:
            if ref['kind'] != 'vehicle':
                continue
            # Reconstruct each path backwards from the vehicle, independent of record order.
            path = [rows[ref['sha256']]]
            for _ in range(6):
                path.append(rows[path[-1]['parentSha256']])
            require([r['kind'] for r in path] ==
                    ['vehicle', 'bench', 'readback', 'delta', 'a2l', 'build', 'order'], 'HISTORY')
            reached.update(map(digest, path))
            vehicle, report, back, delta, a2l, build, order = path
            revision = digest(dict(tenantId=scope['tenantId'], projectId=scope['projectId'],
                                   buildSha256=digest(build), imageSha256=sha(data['image'])))
            require(sha(data['a2l']) == a2l['a2lSha256'] == build['a2lSha256']
                    and sha(data['software']) == build['softwareSha256']
                    and sha(data['baseline']) == delta['baselineSha256']
                    and sha(data['image']) == delta['imageSha256']
                    and sha(data['capture']) == back['captureSha256']
                    and sha(data['receipt']) == back['receiptSha256']
                    and sha(data['readbackPlan']) == back['planSha256']
                    and sha(data['handoff']) == parse(data['receipt'])['handoffSha256'], 'ORIGINAL')
            edits = [dict(key=c['key'], unit=c['unit'], fromRaw=int(c['before']), toRaw=int(c['raw']))
                     for c in cells if c['before'] != c['raw']]
            require(sorted(map(digest, edits)) == sorted(map(digest, delta['changes'])), 'DELTA')
            matches = [r for r in releases if r['vehicleSha256'] == ref['sha256']]
            reviews = [c for c in checks if c['planSha256'] == plan_hash]
            require(len(matches) == len(reviews) == 1, 'HISTORY')
            release, check = matches[0], reviews[0]
            doc = report['document']
            require(check['revision'] == vehicle['revision'] == doc['revision'] == delta['revision'] == revision
                    and report['id'] == doc['id'] and doc['result'] == check['verdict'] == 'pass'
                    and doc['date'] <= plan['asOf'] <= doc['until']
                    and check['checkedAt'] < release['releasedAt'] <= scope['closedAt']
                    and check['reviewer'].lower() != release['authority'].lower()
                    and release['decision'] == 'released' and release['checkSha256'] == digest(check)
                    and check['orderSha256'] == digest(order) and check['reportSha256'] == digest(report), 'HISTORY')
            line = dict(plan=plan['planId'], planVersion=plan['planVersion'], planSha256=plan_hash,
                        reviewer=check['reviewer'], checkedAt=check['checkedAt'], revision=revision,
                        authority=release['authority'], releasedAt=release['releasedAt'], decision=release['decision'])
            for name, entity in dict(vehicle=vehicle, order=order, report=report, check=check, release=release).items():
                line[name] = entity['id']
                line[name+'Version'] = entity['version']
                line[name+'Sha256'] = digest(entity)
            history.append(line)
        require(reached == set(rows), 'HISTORY')
    require(len(history) == len(releases) == len({row['vehicle'] for row in history})
            == len({row['release'] for row in history}), 'HISTORY')
    return plans, history


def impact(scope, history, notice):
    require(notice['format'] == PREFIX+'evidence-revocation/1' and notice['revokedAt'] > scope['closedAt']
            and all(scope[k] == notice[k] for k in ('tenantId', 'projectId')), 'NOTICE')
    selected = [line for line in history if line['reportSha256'] == notice['reportSha256']]
    require(selected and all(line['report'] == notice['reportId'] and line['reportVersion'] == notice['reportVersion']
                             and line['revision'] == notice['revision'] for line in selected), 'NOTICE')
    affected, excluded = {}, {}
    for key in ('vehicle', 'release', 'check', 'order'):
        hits = {row[key] for row in selected}
        affected[key+'s'] = sorted(hits)
        excluded[key+'s'] = sorted({row[key] for row in history} - hits)
    return dict(notice=notice['id'], report=notice['reportId'], affected=affected, excluded=excluded)


def run(args):
    require(len(args) == 5, 'USAGE')
    reviewer, stamp, package, *paths = args
    require(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,127}', reviewer), 'INPUT')
    datetime.strptime(stamp, '%Y-%m-%dT%H:%M:%SZ')
    original = read(package)
    packet = parse(original)
    plans, history = analyse(packet)
    raw = [read(path) for path in paths]
    notices = [parse(data) for data in raw]
    require(notices[0]['id'] != notices[1]['id'] and notices[0]['reportSha256'] != notices[1]['reportSha256']
            and all(n['revokedAt'] < stamp for n in notices), 'NOTICE')
    impacts = [impact(packet['scope'], history, n) for n in notices]
    keys = ('vehicle', 'order', 'report', 'reportVersion', 'check', 'release', 'reviewer', 'authority',
            'checkedAt', 'releasedAt', 'decision', 'revision')
    decisions = [{k: line[k] for k in keys} for line in history]
    return dict(format=PREFIX+'independent-reading/1', method=METHOD, readerSha256=sha(read(__file__)),
                reviewer=reviewer, observedAt=stamp, packageSha256=sha(original),
                noticeSha256=list(map(sha, raw)), historySha256=digest(history),
                findings=dict(plans=plans, history=decisions, impacts=impacts))


if __name__ == '__main__':
    try:
        output = (json.dumps(run(sys.argv[1:]), ensure_ascii=False, indent=2)+'\n').encode()
        require(len(output) <= LIMIT, 'SIZE')
        sys.stdout.buffer.write(output)
    except Stop as exc:
        print(json.dumps(dict(ok=False, issue=str(exc))))
        sys.exit(1 if str(exc) in ('INPUT', 'SIZE', 'FILE', 'USAGE') else 2)
    except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError, RecursionError, ET.ParseError):
        print(json.dumps(dict(ok=False, issue='INPUT')))
        sys.exit(1)
