"""Second reader for the fixed E4/E7 corpus. No application code or target system."""
from hashlib import sha256
import json
from pathlib import Path
import runpy

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
reader = runpy.run_path(str(ROOT / "scripts/read-exchange.py"))


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate key in reference JSON")
    return result


def read(name):
    return json.loads((ROOT / name).read_bytes(), object_pairs_hook=unique)


def same(actual, expected, field):
    if actual != expected:
        raise ValueError(f"Mismatch in {field}")


profile = read("contracts/e7/bench-map.json")
schema = read("contracts/e7/bench-return.schema.json")
returned = read("examples/e7/bench-return.json")
Draft202012Validator.check_schema(schema)
Draft202012Validator(schema).validate(returned)

a2l = (ROOT / "examples/e4/bench.a2l").read_bytes()
image = reader["image"]((ROOT / "examples/e4/values.hex").read_bytes(), True)
source = (ROOT / "examples/e7/bench.cdfx").read_bytes()
cdf = reader["cdfx"](source)
proof = json.loads(source.splitlines()[1][11:-2], object_pairs_hook=unique)
same(returned["format"], "solve-et-calibra/bench-return/1", "format")
same(returned["mapping"], "bench-ecu/1", "mapping")
same(returned["mapping"], profile["version"], "version")
same(proof["schema"], sha256(a2l).hexdigest(), "A2L source")
same(profile["a2lSha256"], proof["schema"], "A2L pin")
same(profile["handoffSha256"], sha256(source).hexdigest(), "handoff pin")
same(proof["xcu"], "ECU_02", "xCU")
same(profile["xcu"], proof["xcu"], "mapped xCU")
for field in ("a2lSha256", "handoffSha256", "xcu"):
    same(returned[field], profile[field], field)

rows = returned["elements"]
same(len(rows), 11, "element count")
same(len({row["target"] for row in rows}), 11, "target count")
same(len({row["key"] for row in rows}), 11, "source count")
same({row["key"]: row["target"] for row in rows}, profile["targets"], "mapping")
same({row["key"]: row["raw"] for row in rows}, cdf["raw"], "raw values")
same({row["key"]: row["address"] for row in rows}, cdf["address"], "addresses")

# Interpret the raw values with the observed type and byte order. The original
# sparse image is the independent oracle, including the 64 KiB boundary.
memory = {}
for row in rows:
    width = {"UWORD": 2, "SBYTE": 1}[row["type"]]
    order = {"BE": "big", "LE": "little", "BYTE": "little"}[row["byteOrder"]]
    data = row["raw"].to_bytes(width, order, signed=width == 1)
    for offset, byte in enumerate(data):
        address = row["address"] + offset
        if address in memory:
            raise ValueError("Overlapping addresses")
        memory[address] = byte

    key = row["key"]
    obj = cdf["objects"][key.split("[")[0]]
    same(row["unit"], obj["unit"], key)
    same(row["dimensions"], obj["dimensions"], key)
    if key.startswith("Torque["):
        x, y = row["indices"]
        same(key, f"Torque[{3 * y + x}]", key)
        same(row["target"], f"TQ[{x},{y}]", key)
        same(row["layout"], "ROW_DIR", key)
        same(row["physical"], obj["values"][y][x], key)
        speed, air = obj["axes"]
        same(row["axes"], [
            dict(kind="COM_AXIS", input="Engine", ref=speed, unit="rpm",
                 value=cdf["objects"][speed]["values"][x]),
            dict(kind="FIX_AXIS", input="Air", ref=None, unit="°C", value=air[y]),
        ], key)
    elif key.startswith("Speed["):
        i, = row["indices"]
        same(key, f"Speed[{i}]", key)
        same(row["target"], f"N[{i}]", key)
        same(row["physical"], obj["values"][i], key)
        same(row["physical"], row["raw"] * 10, key)
    else:
        same(row["target"], key.upper(), key)
        table = row["table"]
        labels = [text for lo, hi, text in table["ranges"] if lo <= row["raw"] <= hi]
        same(labels, obj["values"], key)
        same(row["physical"], labels[0], key)
same(memory, image, "sparse image")
print(f"E7 bench-ecu/1 · {len(rows)} cells · {len(memory)} bytes · CDFX and HEX match")
print("handoff", sha256(source).hexdigest())
print("return ", sha256((ROOT / "examples/e7/bench-return.json").read_bytes()).hexdigest())
