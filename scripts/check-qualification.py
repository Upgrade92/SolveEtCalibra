"""Second reader for the fixed, synthetic E7 corpus. No application imports."""
import json
from hashlib import sha256
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate JSON key")
    return result


def read(name):
    return json.loads((ROOT / name).read_bytes(), object_pairs_hook=unique)


def check(condition, message):
    if not condition:
        raise ValueError(message)


schema = read("contracts/e7/qualification-evidence.schema.json")
Draft202012Validator.check_schema(schema)
index = read("examples/e7/orion-evidence.json")
Draft202012Validator(schema).validate(index)
plan = read("contracts/e7/orion-evidence-plan.json")
check(plan["profile"] == index["profile"] == "orion-evidence/1", "Profile")
check(plan["useCase"] == index["useCase"] == "offline-vehicle-review", "Use case")

# Fixed paths and expected dependencies, never supplied by the file being read.
expected = {
    "TQ-01": ("examples/e7/bench-return.json", "ECU_02", []),
    "SUMS-01": ("examples/e3/orion-pass.json", "GT_EU", []),
    "SUMS-02": ("examples/e7/orion-vehicle.json", "GT_EU", ["SUMS-01"]),
    "SUMS-03": ("examples/e6/orion-responses.json", "GT_EU", ["SUMS-02"]),
    "SUMS-04": ("examples/e7/orion-events.json", "GT_EU", ["SUMS-03"]),
}
links = unique([(r["requirement"], r) for r in index["links"]])
requirements = unique([(r["id"], r) for r in plan["requirements"]])
check(links.keys() == requirements.keys() == expected.keys(), "Membership")
for key, (path, scope, parents) in expected.items():
    req = requirements[key]
    check(req["dependsOn"] == parents and req["scope"] == scope, key)
    check(req["artifact"] == path and req["sha256"] == sha256((ROOT / path).read_bytes()).hexdigest(), key)
    fields = {k: v for k, v in req.items() if k not in ("id", "dependsOn")}
    check(links[key] == dict(fields, requirement=key, result="pass"), key)

proof = index["subject"]
responses = read(expected["SUMS-03"][0])["responses"]
export = responses[16]["body"]
check(responses[16]["step"] == "export" and export["decision"] == "approve", "E6 export")
check(proof == plan["subject"] == {k: export[k] for k in proof}, "Historical decision")
check((proof["importId"], proof["version"], proof["proofId"]) == ("imp-041", 8, "proof-042"), "Import")
check(plan["withdrawal"] == {"proofId": proof["proofId"], "requirement": "SUMS-03"}, "Withdrawal")
vehicle = read(expected["SUMS-02"][0])
check(vehicle["vehicle"]["id"] == proof["vehicleId"] == "GT_EU", "Vehicle")
check(vehicle["vehicle"]["hash"] == proof["revision"], "Revision")
check(proof["evidenceSha256"] == links["SUMS-02"]["sha256"], "Manifest")
integration = vehicle["integration"]
check(integration["passed"] and integration["modelSha256"] == proof["modelSha256"], "Model")
check(index["units"] == read(expected["SUMS-01"][0])["units"] ==
      [u["actual"] for u in integration["units"]], "Unit bindings")
units = unique([(u["xcu"], u["revision"]) for u in index["units"]])
check(units == {u["xcu"]: u["current"]["revision"] for u in vehicle["units"]}, "Member revisions")
tool = read(expected["TQ-01"][0])
check(tool["xcu"] == "ECU_02" and tool["xcu"] not in units, "Wrong scope")
events = read(expected["SUMS-04"][0])["events"]
check({e["itemId"] for e in events} == {"GT-417", "CB-815"}, "ALM coverage")
for event in events:
    check(all(event["evidence"][k] == proof[k] for k in
              ("importId", "version", "decisionId", "proofId", "evidenceSha256")), "ALM proof")
print("E7 orion-evidence/1 · 5 artifacts · 2 vehicle units · E6 export and ALM bindings OK")
