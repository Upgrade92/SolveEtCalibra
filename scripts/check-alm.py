"""Independent check of the public E7 example and its E6 evidence. No network."""

import json
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate JSON key")
    return result


def read(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"), object_pairs_hook=unique)


schema = read("contracts/e7/alm-events.schema.json")
sample = read("examples/e7/orion-events.json")
Draft202012Validator.check_schema(schema)
Draft202012Validator(schema).validate(sample)
responses = read("examples/e6/orion-responses.json")["responses"]
export, current = responses[16:18]
if export["step"] != "export" or export["status"] != 200 or current["step"] != "current":
    raise ValueError("Expected historical export followed by current import")
proof = export["body"]
if (proof["importId"], proof["version"], proof["decision"]) != ("imp-041", 8, "approve"):
    raise ValueError("Unexpected historical decision")

events = sample["events"]
originals = [1, 1, 3, 4, 1, 6, 6]
if len(events) != len(originals) or len({e["eventId"] for e in events}) != 4:
    raise ValueError("Expected four distinct event IDs in seven deliveries")
for i, (row, first) in enumerate(zip(events, originals, strict=True), 1):
    if row != events[first - 1]:
        raise ValueError(f"Different content at delivery {i}")
    for field in ("tenantId", "projectId", "revision"):
        if row[field] != proof[field]:
            raise ValueError(f"Wrong {field} at delivery {i}")
    for field in ("importId", "version", "decisionId", "proofId", "evidenceSha256"):
        if row["evidence"][field] != proof[field]:
            raise ValueError(f"Wrong evidence at delivery {i}")

transitions = [
    (e["source"], e["itemId"], e["sourceVersion"], e["from"], e["to"])
    for e in (events[i - 1] for i in sorted(set(originals)))
]
if transitions != [
    ("jira", "GT-417", 41, "open", "in_review"),
    ("codebeamer", "CB-815", 8, "open", "in_review"),
    ("jira", "GT-417", 42, "in_review", "verified"),
    ("codebeamer", "CB-815", 9, "in_review", "verified"),
]:
    raise ValueError("Unexpected Orion GT transitions")
print("E7 JSON Schema 2020-12 OK · 7 deliveries · 4 transitions · E6 export verified")
