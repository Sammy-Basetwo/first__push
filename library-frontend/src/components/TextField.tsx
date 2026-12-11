import { useId, type ComponentProps, type ReactNode } from 'react'

interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  label: string
  /** Validation message shown under the input. */
  error?: string
  /** Helper text shown under the input when there is no error. */
  hint?: string
  /** Element placed to the right of the input, e.g. a "Verify" button. */
  action?: ReactNode
}

/** Labelled input with an inline error. Every input in the app should use it. */
export default function TextField({
  label,
  error,
  hint,
  action,
  className = '',
  ...rest
}: TextFieldProps) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div>
      <label htmlFor={id} className="label-caps mb-1.5 block">
        {label}
        {rest.required && <span aria-hidden="true"> *</span>}
      </label>
      <div className="flex items-start gap-2">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full rounded-xl border bg-surface px-3 py-2.5 text-sm placeholder:text-muted ${
            error ? 'border-danger-fg' : 'border-line'
          } ${className}`}
          {...rest}
        />
        {action}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-danger-fg">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
