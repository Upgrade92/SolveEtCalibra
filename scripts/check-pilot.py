"""Independent reader for the fixed training deck and both example submissions."""
from collections import Counter, defaultdict
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
from statistics import median

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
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
    # The fixtures contain integer numbers and ASCII property names.
    data = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return sha256(data.encode()).hexdigest()


deck = read(CONTRACT / "pilot-tasks.json")
key = read(CONTRACT / "pilot-key.json")
check(digest(deck) == "ea91233a2ff7192fb4e4c6e8a4cb86286322f07c8e123a19c67be805c952a470", "Deck")
check(digest(key) == "0141bc5199a650d37c28aa46eec7e3f8edc3fd0a8c7b97e8e0a09164ba9973db", "Key")
answers = unique([(r["id"], r) for r in key])
orders = defaultdict(dict)
fields = {"software": "software", "version": "import", "project": "project",
          "axes": "axes", "modeRaw": "raw"}
for task in deck["tasks"]:
    case = task["id"]
    a, b = task["record"], task["delivery"]
    changes = [fields[k] for k in a if a[k] != b[k]]
    if "axes" in changes:
        check(a["axes"] == b["axes"][::-1], "Axis order")
    if date.fromisoformat(task["withdrawnAt"]) <= date.fromisoformat(task["asOf"]):
        changes.append("revoked")
    check(len(changes) <= 1, case)
    reason = changes[0] if changes else "none"
    fleet = unique([(v["vehicle"], v) for v in task["fleet"]])
    check(set(fleet) == set("ABC"), case)
    targets = sorted(k for k, v in fleet.items()
                     if (v["revision"], v["reportId"]) == (task["revision"], task["reportId"]))
    stand = fleet[targets[0]]["stand"]
    check(targets == sorted(k for k, v in fleet.items() if v["stand"] == stand), case)
    check(answers[case] == dict(id=case, reason=reason, stand=stand, vehicles=targets,
                                decision="stop" if changes else "accept"), case)
    orders[task["orderId"]][reason] = task

check(len(orders) == 6 and len(answers) == 12, "Pair count")
reasons = set()
for variants in orders.values():
    check(len(variants) == 2 and "none" in variants, "Missing control")
    control = variants["none"]
    reason, = variants.keys() - {"none"}
    reasons.add(reason)
    other = variants[reason]
    for k in control.keys() - {"id", "delivery", "withdrawnAt"}:
        check(control[k] == other[k], k)
    check((control["withdrawnAt"] != other["withdrawnAt"]) == (reason == "revoked"), reason)
check(reasons == set(fields.values()) | {"revoked"}, "Coverage")

schema = read(CONTRACT / "pilot-submission.schema.json")
Draft202012Validator.check_schema(schema)
timings, manual, crossover = defaultdict(list), Counter(), defaultdict(set)
for team in ("north", "south"):
    doc = read(ROOT / f"examples/e7/pilot-{team}.json")
    Draft202012Validator(schema).validate(doc)
    check(doc.pop("submissionSha256") == digest(doc), team)
    check((doc["deckSha256"], doc["trial"], doc["team"]) == (digest(deck), "DEMO-30", team), team)
    plan = deck["schedule"][team]
    ids = [row["id"] for row in plan]
    check(len(ids) == len(set(ids)) and set(ids) == answers.keys(), team)
    for pair in orders.values():
        x, y = [ids.index(t["id"]) for t in pair.values()]
        check(abs(x - y) >= 4, "Pair spacing")
    counts = Counter()
    for entry, slot in zip(doc["entries"], plan, strict=True):
        case, method = entry["id"], entry["method"]
        check(slot == dict(id=case, method=method), "Assignment")
        check(entry["waitSeconds"] * 1000 <= entry["elapsedMs"], "Wait")
        check(dict(id=case, **entry["response"]) == dict(kind="decision", **answers[case]), case)
        counts[method, answers[case]["decision"]] += 1
        crossover[case].add(method)
        timings[method].append(entry["elapsedMs"])
        manual[method] += entry["manual"]
    check(len(counts) == 4 and set(counts.values()) == {3}, "Balance")
check(all(pair == {"baseline", "solve"} for pair in crossover.values()), "Crossover")
check([median(timings[m]) for m in ("baseline", "solve")] == [100000, 70000], "Synthetic medians")
check(manual == {"baseline": 24, "solve": 12}, "Manual transfers")
print("Training only: 6 pairs, 24/24 sample decisions, balanced teams, schemas and digests OK")
