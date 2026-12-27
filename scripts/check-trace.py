"""Second reader for the fixed OrionCold corpus. No application imports."""
from hashlib import sha256
import json
from pathlib import Path
import xml.etree.ElementTree as ET

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
COLD = ROOT / "examples/e7/cold"
CONTRACT = ROOT / "contracts/e7"


def check(ok, field):
    if not ok:
        raise ValueError(field)


def unique(pairs):
    result = dict(pairs)
    check(len(result) == len(pairs), "Duplicate key")
    return result


def read(path):
    return json.loads(path.read_bytes(), object_pairs_hook=unique)


def digest(value):
    # This corpus uses UTF-8, integer numbers and ASCII property names.
    data = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return sha256(data.encode()).hexdigest()


def file_hash(name):
    return sha256((COLD / name).read_bytes()).hexdigest()


schema = read(CONTRACT / "change-trace.schema.json")
Draft202012Validator.check_schema(schema)
case = read(COLD / "trace.json")
Draft202012Validator(schema).validate(case)
plan = read(CONTRACT / "change-plan.json")
decision = case.pop("decision")
check(digest(case) == decision["archiveSha256"], "Historical inputs")
check(digest(decision) == plan["decisionSha256"], "Decision")
order, build, exchange = case["order"], case["build"], case["exchange"]
project = {"tenantId": "DEMO-EU", "projectId": "OrionCold"}
for record in (case, plan, exchange):
    check(all(record[k] == v for k, v in project.items()), "Project")
check(order == plan["order"] and build == plan["build"], "Scope")
check(order["id"] == exchange["orderId"] == decision["orderId"] == "CR-291", "Order")
check(decision["orderVersion"] == order["version"] == 3, "Order version")
check(build["softwareSha256"] == file_hash("controller.txt"), "Software")
check(build["a2lSha256"] == file_hash("engine.a2l"), "A2L")
check(all(exchange[k] == v for k, v in plan["tool"].items()), "Tool")
check(all(exchange[k] == decision[k] for k in ("importId", "importVersion")), "Import")
base, target = case["states"]
check([base["id"], target["id"]] == ["Serie_01", "Winter_02"], "States")
for state, key in [(base, "baseRevision"), (target, "targetRevision")]:
    data = digest(state["values"])
    check(state["buildId"] == build["id"] and state["datasetSha256"] == data, key)
    revision = digest(dict(project, build=build, datasetSha256=data))
    check(state["revision"] == plan[key] == revision, key)
check(target["revision"] == exchange["revision"] == decision["revision"], "ECM binding")
old, new = base["values"], target["values"]
check(old.keys() == new.keys(), "Cell set")
delta = {k: (old[k] / 2, new[k] / 2) for k in new if old[k] != new[k]}
check(delta == {"IdleSpeed": (800, 900), "StartSpeed[0]": (950, 1050)}, "Delta")
check(order["parameters"] == ["IdleSpeed", "StartSpeed"] and
      (order["min"], order["max"], order["unit"]) == (750, 1100, "rpm"), "Order limits")
cells = unique([(c["key"], c) for c in exchange["cells"]])
check(cells.keys() == new.keys() and len(cells) == 7, "Return coverage")
for key, c in cells.items():
    rpm = key.startswith("StartSpeed[") or key == "IdleSpeed"
    expected = new[key] / 2 if rpm else ("Cold" if key == "Mode" else 35)
    check(c["raw"] == new[key] and c["value"] == expected, key)
    check(c["unit"] == ("rpm" if rpm else ("%" if key == "EgrLimit" else "")), "Unit")
    axes = []
    if key.startswith("StartSpeed["):
        i = int(key[-2])
        axes = [{"input": "Coolant", "value": [-20, 20][i % 2], "unit": "°C"},
                {"input": "Battery", "value": [10, 14][i // 2], "unit": "V"}]
    check(c["axes"] == axes and c["maturity"] == "checked", key)
check(cells["StartSpeed[0]"]["axes"] == order["point"], "Operating point")

# Compare the actual XML, not just the JSON envelope or its printed hash.
for name, key, role in [("winter.cdfx", "handoffSha256", "handoff"),
                        ("return.cdfx", "returnSha256", "IMP-291")]:
    check(exchange[key] == file_hash(name), name)
    text = (COLD / name).read_text(encoding="utf-8")
    meta = json.loads(text.splitlines()[1][11:-2], object_pairs_hook=unique)
    check(meta["schema"] == build["a2lSha256"] and meta["xcu"] == "ECM_01", name)
    check({k: v["raw"] for k, v in meta["cells"].items()} == new, name)
    for k in new:
        check(meta["meta"][k] == {"label": "checked", "attributes": {
            "order": "CR-291", "project": "OrionCold", "revision": target["revision"],
            "role": role}}, k)
    root = ET.fromstring(text)
    elements = unique([(x.findtext("SHORT-NAME"), x) for x in root.iter("SW-INSTANCE")])
    check(set(elements) == {"IdleSpeed", "StartSpeed", "Mode", "EgrLimit"}, "XML names")
    path = "SW-VALUE-CONT/SW-VALUES-PHYS/"
    check(elements["IdleSpeed"].findtext(path + "V") == "900", "Idle")
    check(elements["EgrLimit"].findtext(path + "V") == "35", "EGR")
    check(elements["Mode"].findtext(path + "VT") == "Cold" and new["Mode"] == 10, "Mode")
    grid = elements["StartSpeed"]
    check([[int(v.text) for v in group] for group in grid.findall(path + "VG")] ==
          [[1050, 850], [900, 800]], "Map")
    check([(axis.findtext("UNIT-DISPLAY-NAME"),
            [int(v.text) for v in axis.findall("SW-VALUES-PHYS/V")])
           for axis in grid.iter("SW-AXIS-CONT")] == [("°C", [-20, 20]), ("V", [10, 14])], "Axes")

plm, event = case["plm"], plan["withdrawal"]
check(digest(plm) == plan["plmSha256"], "PLM")
check(decision["reviewer"] != order["owner"] and decision["result"] == "approve", "Review")
check(decision["at"] < event["at"], "Event order")
reports = unique([(r["report"]["revision"], r) for r in case["reports"]])
vehicles = unique([(v["id"], v) for v in plm["vehicles"]])
affected = []
for vehicle, state, peer in [("A", base, "TCM_01"), ("B", target, "TCM_01"), ("C", target, "THM_01")]:
    v = vehicles[vehicle]
    check(v["previous"] == base["revision"] and v["revision"] == state["revision"], vehicle)
    check(v["companion"] == peer and v["stand"] == state["id"], vehicle)
    check(all(v[k] == build[k] for k in ("xcu", "hardware", "software", "rxswin")), vehicle)
    row = reports[v["revision"]]
    report = row["report"]
    check(row["datasetSha256"] == state["datasetSha256"], "Measured state")
    check(row["sha256"] == digest(report) and report["policy"] == digest(plan["bench"]), "Report")
    check(report["result"] == "pass" and report["setup"] == order["criterion"], "Run")
    check(report["date"] <= decision["at"][:10] < event["at"][:10] <= report["until"], "Dates")
    if (report["id"], row["sha256"], v["revision"]) == (
            event["reportId"], event["reportSha256"], event["revision"]):
        affected.append(vehicle)
check(all(event[k] == decision[k] for k in ("reportId", "reportSha256", "revision")), "Withdrawal")
check(affected == ["B", "C"] and set(vehicles) - set(affected) == {"A"}, "Impact")
print("OrionCold · CR-291 · 2/7 cells changed · both CDFX verified · BENCH-02 → B, C · A unchanged")
