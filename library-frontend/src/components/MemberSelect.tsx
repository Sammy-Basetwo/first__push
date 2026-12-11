import { useId } from 'react'
import { useMemberDirectory } from '../hooks/useMemberDirectory'

interface MemberSelectProps {
  label: string
  value: string
  onChange: (value: string) => void
  /** Text for the empty option, e.g. "All members". Defaults to "Select a member". */
  emptyLabel?: string
  required?: boolean
  error?: string
  /** Hide the visible label (still read by screen readers). */
  hideLabel?: boolean
}

/** Dropdown of members (first 100). Librarian pages only. */
export default function MemberSelect({
  label,
  value,
  onChange,
  emptyLabel = 'Select a member',
  required,
  error,
  hideLabel,
}: MemberSelectProps) {
  const id = useId()
  const { query, members } = useMemberDirectory()

  return (
    <div>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'label-caps mb-1.5 block'}>
        {label}
        {required && !hideLabel && <span aria-hidden="true"> *</span>}
      </label>
      <select
        id={id}
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        disabled={query.isPending}
        aria-invalid={error ? true : undefined}
        className={`w-full rounded-xl border bg-surface px-3 py-2.5 text-sm ${
          error ? 'border-danger-fg' : 'border-line'
        }`}
      >
        <option value="">{query.isPending ? 'Loading members…' : emptyLabel}</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.fullName} ({m.regNo})
          </option>
        ))}
      </select>
      {query.isError && (
        <p className="mt-1 text-xs text-danger-fg">Could not load members.</p>
      )}
      {error && <p className="mt-1 text-xs text-danger-fg">{error}</p>}
    </div>
  )
}
