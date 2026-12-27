import { z } from 'zod'
import spec from './openapi.json'

const { schemas } = spec.components
export type SchemaName = keyof typeof schemas

// The contract only uses local, acyclic references. Validate the very document
// that is offered for download, without a network resolver or a deployed API.
export function resolve(value: unknown, seen: string[] = []): unknown {
  if (Array.isArray(value)) return value.map((v) => resolve(v, seen))
  if (!value || typeof value !== 'object') return value
  if ('$ref' in value) {
    const ref = String(value.$ref)
    if (
      !/^#\/components\/(schemas|parameters|responses|examples)\/\w+$/.test(ref) ||
      seen.includes(ref)
    )
      throw Error(ref)
    let target: unknown = spec
    for (const key of ref.slice(2).split('/')) {
      if (!target || typeof target !== 'object' || !Object.hasOwn(target, key)) throw Error(ref)
      target = (target as Record<string, unknown>)[key]
    }
    return resolve(target, [...seen, ref])
  }
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v, seen)]))
}
export const validator = (name: SchemaName) =>
  z.fromJSONSchema(resolve(schemas[name]) as z.core.JSONSchema.JSONSchema)

const validators = new Map<string, z.ZodType>()
// Resolve the response schema from the recorded operation and HTTP status.
// An otherwise valid response to a different operation is not interchangeable.
export function responseSchema(operation: string, status: number) {
  const key = operation + '#' + status
  let schema = validators.get(key)
  if (!schema) {
    const op = Object.values(spec.paths)
      .map((p) => ('post' in p ? p.post : p.get))
      .find((o) => o.operationId === operation)
    if (!op || !Object.hasOwn(op.responses, status)) return undefined
    const response = resolve((op.responses as Record<number, unknown>)[status]) as {
      content: { 'application/json': { schema: z.core.JSONSchema.JSONSchema } }
    }
    schema = z.fromJSONSchema(response.content['application/json'].schema)
    validators.set(key, schema)
  }
  return schema
}
