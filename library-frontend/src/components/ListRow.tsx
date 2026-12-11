import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import IconTile from './IconTile'

interface ListRowProps {
  icon: LucideIcon
  iconTone?: 'gray' | 'cream'
  title: string
  /** Muted line under the title, e.g. "Borrowed 3 Nov · Due 17 Nov". */
  meta?: ReactNode
  /** Bold text on the right, e.g. "KES 30". */
  value?: ReactNode
  /** Small element under the value, usually a <StatusBadge />. */
  status?: ReactNode
  /** Makes the whole row a link. */
  to?: string
}

const ROW =
  'flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0'

export default function ListRow({
  icon,
  iconTone = 'gray',
  title,
  meta,
  value,
  status,
  to,
}: ListRowProps) {
  const content = (
    <>
      <div className="flex min-w-0 items-center gap-3">
        <IconTile icon={icon} tone={iconTone} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-fg">{title}</p>
          {meta && <p className="truncate text-xs text-muted">{meta}</p>}
        </div>
      </div>
      {(value || status) && (
        <div className="flex shrink-0 flex-col items-end gap-1">
          {value && <span className="font-bold text-fg">{value}</span>}
          {status}
        </div>
      )}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={`${ROW} rounded-lg hover:bg-page`}>
        {content}
      </Link>
    )
  }
  return <div className={ROW}>{content}</div>
}
