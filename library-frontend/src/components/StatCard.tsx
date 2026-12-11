import type { LucideIcon } from 'lucide-react'
import IconTile from './IconTile'

interface StatCardProps {
  /** Small uppercase label, e.g. "ACTIVE LOANS". */
  label: string
  value: string | number
  /** Muted line under the number. */
  hint?: string
  icon?: LucideIcon
  /** "accent" colors the number gold for key figures. */
  tone?: 'default' | 'accent'
}

export default function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
}: StatCardProps) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-line bg-surface p-6 shadow-sm">
      <div className="min-w-0">
        <p className="label-caps text-muted">{label}</p>
        <p
          className={`stat-number mt-2 ${tone === 'accent' ? 'text-accent-dark' : 'text-fg'}`}
        >
          {value}
        </p>
        {hint && <p className="mt-1 text-muted">{hint}</p>}
      </div>
      {icon && <IconTile icon={icon} tone="cream" />}
    </div>
  )
}
