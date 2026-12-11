import type { ReactNode } from 'react'

type Tone = 'success' | 'warning' | 'danger' | 'neutral'

const TONES: Record<Tone, string> = {
  success: 'bg-success-bg text-success-fg',
  warning: 'bg-warning-bg text-warning-fg',
  danger: 'bg-danger-bg text-danger-fg',
  neutral: 'bg-tile-gray text-muted',
}

/** Maps the API status values to a tone and a readable label. */
const STATUS_MAP: Record<string, { tone: Tone; label: string }> = {
  // loans
  active: { tone: 'success', label: 'Active' },
  returned: { tone: 'neutral', label: 'Returned' },
  overdue: { tone: 'danger', label: 'Overdue' },
  // fines
  unpaid: { tone: 'warning', label: 'Unpaid' },
  paid: { tone: 'success', label: 'Settled' },
  // reservations
  waiting: { tone: 'warning', label: 'Waiting' },
  ready: { tone: 'success', label: 'Ready' },
  fulfilled: { tone: 'success', label: 'Fulfilled' },
  cancelled: { tone: 'neutral', label: 'Cancelled' },
  // notifications
  pending: { tone: 'warning', label: 'Pending' },
  sent: { tone: 'success', label: 'Sent' },
  failed: { tone: 'danger', label: 'Failed' },
}

interface StatusBadgeProps {
  /** An API status such as "overdue" or "paid". */
  status?: string
  /** Use with children for a custom badge, e.g. tone="success" Up to Date. */
  tone?: Tone
  children?: ReactNode
}

export default function StatusBadge({ status, tone, children }: StatusBadgeProps) {
  const mapped = status ? STATUS_MAP[status] : undefined
  const finalTone = tone ?? mapped?.tone ?? 'neutral'
  const label = children ?? mapped?.label ?? status

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[finalTone]}`}
    >
      {label}
    </span>
  )
}
