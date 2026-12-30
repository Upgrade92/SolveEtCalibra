import type { Kind } from './direct-layout'
import { check } from './image'

// A small, data-only subset of the ASAP2 basic formula. Programs contain
// constants and opcodes only. No variable lookup or calls into a host language.
const unary = {
  abs: Math.abs,
  sqrt: Math.sqrt,
  exp: Math.exp,
  log: Math.log,
  log10: Math.log10,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
}
type Unary = keyof typeof unary
type Binary = '+' | '-' | '*' | '/' | 'pow'
type Step = number | 'X' | 'neg' | Unary | Binary
type Program = { source: string; code: Step[] }
export type Formula = { forward: Program; inverse?: Program }

// Compare the source with its shortest binary64 round-trip spelling. Reject
// lost significant digits, including a nonzero input silently becoming zero.
function decimalParts(text: string) {
  const [mantissa, exponent] = text.toLowerCase().split('e')
  const [whole, fraction = ''] = mantissa!.replace(/^[+-]/, '').split('.')
  const digits = (whole + fraction).replace(/^0+/, '')
  const significant = digits.replace(/0+$/, '')
  return significant
    ? significant +
        'e' +
        (Number(exponent ?? 0) - fraction.length + digits.length - significant.length)
    : '0'
}
export function formulaNumber(text: string) {
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return NaN
  const n = Number(text)
  return Number.isFinite(n) && decimalParts(text) === decimalParts(String(n)) ? n : NaN
}

export function compileFormula(source: string): Program {
  check(source.length <= 256, 'FORMULA_LIMIT')
  const lexer = /[ \r\n\t]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z_0-9]*|[-+*/(),]/y
  const tokens: string[] = []
  while (lexer.lastIndex < source.length) {
    const t = lexer.exec(source)?.[0]
    check(t, 'FORMULA_SYNTAX')
    if (!/^\s/.test(t)) tokens.push(t)
    check(tokens.length <= 96, 'FORMULA_LIMIT')
  }
  let i = 0,
    variables = 0
  const code: Step[] = []
  function take(t: string) {
    if (tokens[i] !== t) return false
    i++
    return true
  }
  function atom(depth: number) {
    check(depth <= 16, 'FORMULA_LIMIT')
    const t = tokens[i++]
    check(t, 'FORMULA_SYNTAX')
    if (t === '+' || t === '-') {
      atom(depth + 1)
      if (t === '-') code.push('neg')
    } else if (t === '(') {
      sum(depth + 1)
      check(take(')'), 'FORMULA_SYNTAX')
    } else if (t === 'X' || t === 'X1') {
      code.push('X')
      variables++
    } else if (/^[\d.]/.test(t)) {
      const n = formulaNumber(t)
      check(Number.isFinite(n), 'FORMULA_DOMAIN')
      code.push(n)
    } else {
      check((Object.hasOwn(unary, t) || t === 'pow') && take('('), 'FORMULA_SYNTAX')
      const before = variables
      sum(depth + 1)
      if (t === 'pow') {
        const after = variables
        check(take(','), 'FORMULA_SYNTAX')
        sum(depth + 1)
        check(before === after || after === variables, 'FORMULA_SYNTAX')
      }
      check(take(')'), 'FORMULA_SYNTAX')
      code.push(t as Unary | 'pow')
    }
  }
  function product(depth: number) {
    atom(depth)
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++] as '*' | '/'
      atom(depth)
      code.push(op)
    }
  }
  function sum(depth: number) {
    product(depth)
    while (tokens[i] === '+' || tokens[i] === '-') {
      const op = tokens[i++] as '+' | '-'
      product(depth)
      code.push(op)
    }
  }
  sum(0)
  check(i === tokens.length && variables > 0, 'FORMULA_SYNTAX')
  check(code.length <= 64, 'FORMULA_LIMIT')
  return { source, code }
}

export function evaluateFormula(program: Program, input: number) {
  check(Number.isFinite(input), 'FORMULA_DOMAIN')
  const stack: number[] = []
  for (const op of program.code) {
    if (typeof op === 'number') stack.push(op)
    else if (op === 'X') stack.push(input)
    else {
      const b = stack.pop()!
      let result: number
      switch (op) {
        case 'neg':
          result = -b
          break
        case '+':
          result = stack.pop()! + b
          break
        case '-':
          result = stack.pop()! - b
          break
        case '*':
          result = stack.pop()! * b
          break
        case '/':
          check(b !== 0, 'FORMULA_DOMAIN')
          result = stack.pop()! / b
          break
        case 'pow': {
          const base = stack.pop()!
          check(base !== 0 || b > 0, 'FORMULA_DOMAIN')
          result = Math.pow(base, b)
          break
        }
        default:
          result = unary[op](b)
      }
      check(Number.isFinite(result), 'FORMULA_DOMAIN')
      stack.push(result)
    }
  }
  check(stack.length === 1, 'FORMULA_SYNTAX')
  return stack[0] === 0 ? 0 : stack[0]!
}

const domains = {
  UBYTE: [0, 255],
  SBYTE: [-128, 127],
  UWORD: [0, 65535],
  SWORD: [-32768, 32767],
} as const
type Field = { formula?: Formula; type: Kind }
export function formulaLock(p: Field) {
  if (!p.formula) return
  if (!p.formula.inverse) return 'missing' as const
  if (!Object.hasOwn(domains, p.type)) return 'width' as const
}

// Distinguish machine roundoff from a setpoint between two representable codes.
const close = (a: number, b: number) =>
  Math.abs(a - b) <= 8 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b))
export function invertFormula(f: Formula, value: number) {
  check(f.inverse, 'FORMULA_READ_ONLY')
  const x = evaluateFormula(f.inverse, value)
  const code = Math.round(x)
  check(
    Number.isSafeInteger(code) &&
      Math.abs(x - code) <= 32 * Number.EPSILON * Math.max(1024, Math.abs(code)),
    'FORMULA_INVERSE',
  )
  check(close(evaluateFormula(f.forward, code), value), 'FORMULA_INVERSE')
  return code === 0 ? 0 : code
}

// A successful round trip must hold on the entire storage domain, not just
// a few samples or a conveniently chosen interval of physical limits.
export function formulaVerifier() {
  const verified = new Map<Formula, Set<Kind>>()
  let remaining = 16_000_000
  return (p: Field) => {
    const f = p.formula
    if (!f?.inverse || formulaLock(p)) return
    let types = verified.get(f)
    if (!types) verified.set(f, (types = new Set()))
    if (types.has(p.type)) return
    const [lo, hi] = domains[p.type as keyof typeof domains]
    remaining -= (hi - lo + 1) * (2 * f.forward.code.length + f.inverse.code.length)
    check(remaining >= 0, 'FORMULA_LIMIT')
    let previous: number | undefined,
      direction = 0
    for (let raw = lo; raw <= hi; raw++) {
      const y = evaluateFormula(f.forward, raw)
      if (previous !== undefined) {
        const d = Math.sign(y - previous)
        check(
          Math.abs(y - previous) >
            32 * Number.EPSILON * Math.max(Math.abs(y), Math.abs(previous)) &&
            (!direction || d === direction),
          'FORMULA_INVERSE',
        )
        direction = d
      }
      check(invertFormula(f, y) === raw, 'FORMULA_INVERSE')
      previous = y
    }
    types.add(p.type)
  }
}
