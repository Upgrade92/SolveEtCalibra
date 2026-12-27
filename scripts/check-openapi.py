"""Optional second reader for the public E6 document. No network resolution."""

import json
from pathlib import Path

from fastapi.openapi.models import OpenAPI
from jsonschema import Draft202012Validator


def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate key {key}")
        result[key] = value
    return result


source = Path(__file__).resolve().parents[1] / "contracts/e6/openapi.json"
spec = json.loads(source.read_text(encoding="utf-8"), object_pairs_hook=unique)
OpenAPI.model_validate(spec)


def expand(item, stack=()):
    if isinstance(item, list):
        return [expand(entry, stack) for entry in item]
    if not isinstance(item, dict):
        return item
    if "$ref" in item:
        ref = item["$ref"]
        if not ref.startswith("#/components/") or ref in stack or len(item) != 1:
            raise ValueError(f"Expected a single, acyclic local reference {ref}")
        target = spec
        for key in ref[2:].split("/"):
            target = target[key]
        return expand(target, (*stack, ref))
    return {key: expand(value, stack) for key, value in item.items()}


def validate(schema, example):
    validator = Draft202012Validator(schema, format_checker=Draft202012Validator.FORMAT_CHECKER)
    validator.validate(example)


schemas = expand(spec["components"]["schemas"])
for schema in schemas.values():
    Draft202012Validator.check_schema(schema)

seen = set()
for path in expand(spec["paths"]).values():
    for param in path["parameters"]:
        validate(param["schema"], param["example"])
    op = path.get("post") or path["get"]
    messages = list(op["responses"].values())
    if "requestBody" in op:
        messages.append(op["requestBody"])
    for message in messages:
        media = message["content"]["application/json"]
        for name, example in media.get("examples", {}).items():
            validate(media["schema"], example["value"])
            seen.add(name)

missing = set(spec["components"]["examples"]) - seen
if missing:
    raise ValueError(f"Unreferenced examples {sorted(missing)}")
print(f"OpenAPI {spec['openapi']} · {len(spec['paths'])} paths · {len(schemas)} schemas · {len(seen)} examples")

# Read the published response fixture independently of the TypeScript plan.
# Bind each row to the operation, never infer a schema from the response body.
fixture = source.parents[2] / "examples/e6/orion-responses.json"
transcript = json.loads(fixture.read_text(encoding="utf-8"), object_pairs_hook=unique)
if transcript["contractVersion"] != spec["info"]["version"]:
    raise ValueError("Transcript and contract versions differ")
operations = {
    op["operationId"]: op["responses"]
    for path in expand(spec["paths"]).values()
    for op in [path.get("post") or path["get"]]
}
order = [
    *["importProject"] * 5,
    "checkImport", "checkImport", "requestChallenge",
    *["decideRelease"] * 3,
    *["importProject"] * 4,
    "decideRelease", "exportRelease", "checkImport",
]
for operation, row in zip(order, transcript["responses"], strict=True):
    message = operations[operation][str(row["status"])]
    validate(message["content"]["application/json"]["schema"], row["body"])
print(f"{transcript['scenario']} · {len(order)} responses checked against their operation and status")
