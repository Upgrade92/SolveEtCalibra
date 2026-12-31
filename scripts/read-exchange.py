"""Independent test reader for the synthetic exchange corpus, Python 3 stdlib."""
import json
import sys
import xml.etree.ElementTree as ET


def values(node):
    result = []
    for item in node:
        if item.tag == "VG":
            result.append(values(item))
        elif item.tag == "V":
            result.append(float(item.text))
        elif item.tag == "VT":
            result.append(item.text)
        else:
            raise ValueError(item.tag)
    return result


def cdfx(source):
    parser = ET.XMLParser(target=ET.TreeBuilder(insert_pis=True))
    packet = ET.fromstring(b"<wrapper>" + source.split(b"\n", 1)[1] + b"</wrapper>", parser)
    pi, root = packet
    tag, message = pi.text.split(" ", 1)
    assert tag == "sec-data" and root.tag == "MSRSW"
    proof = json.loads(message)
    assert proof["profile"] == 1
    objects = {}
    for parameter in root.iter("SW-INSTANCE"):
        name = parameter.findtext("SHORT-NAME")
        assert name not in objects
        data = parameter.find("SW-VALUE-CONT")
        axes = [a.findtext("SW-INSTANCE-REF") or values(a.find("SW-VALUES-PHYS"))
                for a in parameter.findall("SW-AXIS-CONTS/SW-AXIS-CONT")]
        objects[name] = dict(unit=data.findtext("UNIT-DISPLAY-NAME", ""),
                             dimensions=[int(i.text) for i in data.findall("SW-ARRAYSIZE/V")],
                             values=values(data.find("SW-VALUES-PHYS")), axes=axes)
    return dict(objects=objects, meta=proof["meta"],
                address={k: v["address"] for k, v in proof["cells"].items()},
                raw={k: v["raw"] for k, v in proof["cells"].items()})


def image(source, intel):
    """Read the records in the test corpus independently from the JS decoder."""
    result = {}
    base = 0
    for line in source.decode("ascii").splitlines():
        line = line.strip()
        if not line:
            continue
        data = bytes.fromhex(line[1 if intel else 2:])
        assert len(data) == data[0] + (5 if intel else 1)
        assert sum(data) % 256 == (0 if intel else 255)
        if intel:
            if data[3] in (2, 4):
                base = int.from_bytes(data[4:-1], "big") << (4 if data[3] == 2 else 16)
            if data[3] != 0:
                continue
            address, payload = base + int.from_bytes(data[1:3], "big"), data[4:-1]
        else:
            if line[1] not in "123":
                continue
            start = 2 + int(line[1])
            address, payload = int.from_bytes(data[1:start], "big"), data[start:-1]
        for offset, byte in enumerate(payload):
            assert address + offset not in result
            result[address + offset] = byte
    return result


def orion_binary(data):
    """Fixed oracle for the 48-byte fixture. Do not consume the product map."""
    assert len(data) == 48
    result = {}
    # Continuous spans, deliberately independent of the file's block boundaries.
    for offset, start, length in [(0, 0xff00, 4), (4, 0xff08, 9), (13, 0xff3d, 3),
                                  (16, 0xfff0, 5), (21, 0xfff8, 27)]:
        for i in range(length):
            result[start + i] = data[offset + i]
    return result


if __name__ == "__main__":
    readers = {"cdfx": cdfx, "hex": lambda data: image(data, True),
               "s19": lambda data: image(data, False), "orion-bin": orion_binary}
    print(json.dumps(readers[sys.argv[1]](sys.stdin.buffer.read())))
