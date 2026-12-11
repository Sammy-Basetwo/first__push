import { AlertTriangle, RefreshCw } from 'lucide-react'
import { getErrorMessage, isServiceUnavailable } from '../api/client'
import Button from './Button'

interface ErrorBoxProps {
  /** The error from a failed query or mutation. */
  error: unknown
  /** Shows a "Try again" button, e.g. query.refetch. */
  onRetry?: () => void
  title?: string
}

/** Readable error with an optional retry. Handles the 503 "Service unavailable" case. */
export default function ErrorBox({ error, onRetry, title }: ErrorBoxProps) {
  const unavailable = isServiceUnavailable(error)
  const heading = title ?? (unavailable ? 'Service unavailable' : 'Something went wrong')

  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-2xl border border-line bg-surface px-6 py-12 text-center shadow-sm"
    >
      <span
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger-bg text-danger-fg"
      >
        <AlertTriangle size={20} />
      </span>
      <h2 className="card-title mt-4">{heading}</h2>
      <p className="mt-1 max-w-sm text-muted">{getErrorMessage(error)}</p>
      {onRetry && (
        <Button variant="ghost" className="mt-5" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          Try again
        </Button>
      )}
    </div>
  )
}
