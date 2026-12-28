"""Second reader for the published CR-291 qualification fixtures. No app imports."""
from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "contracts/e7"
EXAMPLES = ROOT / "examples/e7"


def check(ok, label):
    if not ok:
        raise ValueError(label)


def unique(pairs):
    obj = dict(pairs)
    check(len(obj) == len(pairs), "Duplicate key")
    return obj


def read(path):
    return json.loads(path.read_bytes(), object_pairs_hook=unique)


def digest(value):
    # All keys are ASCII and all numbers are integral in this corpus.
    raw = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return sha256(raw.encode()).hexdigest()


def file_hash(path):
    return sha256(path.read_bytes()).hexdigest()


plan = read(CONFIG / "qualification-plan.json")
rules = read(CONFIG / "change-plan.json")
source = EXAMPLES / "cold/trace.json"
trace = read(source)
kit = read(EXAMPLES / "qualification-kit.json")
blank = read(EXAMPLES / "qualification-template.json")
schema = read(CONFIG / "qualification-kit.schema.json")
Draft202012Validator.check_schema(schema)
for doc in (kit, blank):
    Draft202012Validator(schema).validate(doc)
    check(doc["profile"] == plan["profile"] == "orion-kit/1", "Profile")
    check(doc["planSha256"] == digest(plan), "Plan")
    check(doc["tool"] == plan["tool"], "Tool")
    check(all(doc[key] is None for key in ("approval", "tcl", "independentReview")), "Boundary")
check(plan["traceSha256"] == file_hash(source), "Archive")
check(plan["rulesSha256"] == file_hash(CONFIG / "change-plan.json"), "Trace policy")
for name in ("change-cases.ts", "change-trace.ts"):
    check(plan["sources"][name] == file_hash(CONFIG / name), name)
check(not blank["evidence"] and blank["change"]["action"] is None, "Blank template")
check(digest({k: v for k, v in kit.items() if k != "change"}) ==
      "b050c50db3d0a6559c7e5c03fdd6cc6107531f42a7c759bc991f1d4662c4d639", "Reference basis")
check(kit["change"]["action"] == "retest", "Change review")
check(all(len(rows) == 7 for rows in
          (plan["cases"], kit["analysis"], blank["analysis"], kit["evidence"])), "Coverage")

# Reconstruct the two complete reports independently of the TypeScript trace.
order, build, exchange = trace["order"], trace["build"], trace["exchange"]
check((order["id"], order["version"]) == ("CR-291", 3), "Scope")
event = rules["withdrawal"]
forward = dict(tenantId=trace["tenantId"], projectId=trace["projectId"], orderId=order["id"],
               owner=order["owner"], buildId=build["id"], a2lSha256=build["a2lSha256"],
               plmId=trace["plm"]["id"], importId=exchange["importId"],
               handoffSha256=exchange["handoffSha256"], returnSha256=exchange["returnSha256"],
               targets=["B", "C"], excluded=["A"])
forward.update({k: order[k] for k in ("from", "to")})
delta = []
for k, old, new, axes in (("IdleSpeed", 1600, 1800, []), ("StartSpeed[0]", 1900, 2100, order["point"])):
    check([s["values"][k] for s in trace["states"]] == [old, new], k)
    delta.append({"key": k, "fromRaw": old, "toRaw": new, "from": old // 2, "to": new // 2,
                  "unit": "rpm", "axes": axes})
paths = []
for v in trace["plm"]["vehicles"]:
    changed = v["id"] in forward["targets"]
    receipt, = [r for r in trace["reports"] if r["report"]["revision"] == v["revision"]]
    paths.append(dict(id=v["id"], stand=v["stand"], companion=v["companion"], revision=v["revision"],
                      reportId=receipt["report"]["id"], reportSha256=receipt["sha256"],
                      runId=receipt["runId"], orderId=order["id"] if changed else None,
                      owner=order["owner"] if changed else None,
                      status="covered" if changed else "unaffected"))
control = dict(ok=True, checkpoint="release", asOf=trace["decision"]["at"], history=trace["decision"],
               forward=forward, delta=delta, paths=paths, recheck=[], traceSha256=file_hash(source))
withdrawn = deepcopy(control)
withdrawn.update(ok=False, checkpoint="revoked", asOf=event["at"],
                 issue=dict(code="REVOKED", field="BENCH-02"))
for path in withdrawn["paths"]:
    if all(path[k] == event[k] for k in ("reportId", "reportSha256", "revision")):
        path["status"] = "recheck"
        withdrawn["recheck"].append(path["id"])
check(withdrawn["recheck"] == ["B", "C"], "Revocation")


def negative_input(index):
    d = deepcopy(trace)
    # P4.29 serializes the typed vehicle records in this field order.
    names = ("id", "previous", "stand", "xcu", "hardware", "software", "rxswin",
             "revision", "companion", "companionRevision")
    d["plm"]["vehicles"] = [{k: v[k] for k in names} for v in d["plm"]["vehicles"]]
    cells = {c["key"]: c for c in d["exchange"]["cells"]}
    if index == 1:
        d["states"][1]["values"]["EgrLimit"] = 36
    elif index == 2:
        d["build"]["software"] = "ECM-SW-8"
    elif index == 3:
        d["exchange"]["importVersion"] = 3
    elif index == 4:
        d["exchange"]["projectId"] = "OrionOther"
    elif index == 5:
        cells["StartSpeed[0]"]["axes"].reverse()
    elif index == 6:
        cells["Mode"]["raw"] = 11
    return sha256((json.dumps(d, indent=2, ensure_ascii=False) + "\n").encode()).hexdigest()


expected = [("SCOPE", "EgrLimit"), ("BUILD", "build"), ("IMPORT", "exchange"),
            ("CONTEXT", "project"), ("AXES", "StartSpeed[0]"), ("RAW", "Mode"),
            ("REVOKED", "BENCH-02")]
for i, (code, field) in enumerate(expected, 1):
    suffix = f"-{i:02d}"
    links = dict(requirement="REQ"+suffix, effect="FX"+suffix, control="CTL"+suffix,
                 challenge="NEG"+suffix, evidence="EV"+suffix)
    for data in (plan["cases"], kit["analysis"], blank["analysis"]):
        check(all(data[i-1][k] == v for k, v in links.items()), suffix)
    issue = dict(code=code, field=field)
    check(plan["cases"][i-1]["expected"] == issue, code)
    result = withdrawn if i == 7 else dict(ok=False, checkpoint="release", issue=issue,
                                           traceSha256=negative_input(i))
    record = dict(id=links["evidence"], version=1, requirement=links["requirement"],
                  toolVersion=kit["tool"]["version"], planSha256=digest(plan),
                  control=dict(test=links["control"], code="ACCEPT", field="CR-291",
                               inputSha256=file_hash(source), reportSha256=digest(control)),
                  challenge=dict(test=links["challenge"], **issue,
                                 inputSha256=result["traceSha256"], reportSha256=digest(result)))
    check(record == kit["evidence"][i-1], links["evidence"])
print("CR-291 · 7 pairs · 14 input and report digests verified · no approval")
