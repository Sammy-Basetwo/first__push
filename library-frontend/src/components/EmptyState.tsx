import type { ReactNode } from 'react'
import { Inbox, type LucideIcon } from 'lucide-react'
import IconTile from './IconTile'

interface EmptyStateProps {
  title: string
  description?: string
  icon?: LucideIcon
  /** Optional call to action, e.g. a <Button> or a link. */
  action?: ReactNode
}

/** Shown when a list or search returns nothing. */
export default function EmptyState({
  title,
  description,
  icon = Inbox,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-line bg-surface px-6 py-12 text-center shadow-sm">
      <IconTile icon={icon} tone="cream" />
      <h2 className="card-title mt-4">{title}</h2>
      {description && <p className="mt-1 max-w-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
