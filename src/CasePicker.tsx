import { ChevronRight, ListChecks } from 'lucide-react'

export function CasePicker<Key extends string>({
  label,
  options,
  scenario,
  pick,
}: {
  label: string
  options: Record<Key, readonly [string, string]>
  scenario: Key
  pick: (value: Key) => void
}) {
  const cases = Object.keys(options) as Key[]
  return (
    <section className="card contract-list" aria-label={label}>
      <h2>
        <ListChecks />
        {label}
      </h2>
      <ol>
        {cases.map((value) => (
          <li key={value}>
            <button
              onClick={() => pick(value)}
              aria-current={scenario === value ? 'true' : undefined}
            >
              {options[value][0]}
              <ChevronRight />
            </button>
          </li>
        ))}
      </ol>
      <select aria-label={label} value={scenario} onChange={(e) => pick(e.target.value as Key)}>
        {cases.map((value) => (
          <option key={value} value={value}>
            {options[value][0]}
          </option>
        ))}
      </select>
    </section>
  )
}
