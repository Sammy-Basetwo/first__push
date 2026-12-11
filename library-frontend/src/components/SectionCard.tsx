import { useId, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

interface SectionCardProps {
  title: string
  subtitle?: string
  /** Adds a "View All >" link to this route. */
  viewAllTo?: string
  /** Optional element on the right of the header (a button, a filter...). */
  action?: ReactNode
  className?: string
  children: ReactNode
}

/** White card with a title, muted subtitle and an optional "View All >" link. */
export default function SectionCard({
  title,
  subtitle,
  viewAllTo,
  action,
  className = '',
  children,
}: SectionCardProps) {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-2xl border border-line bg-surface p-6 shadow-sm ${className}`}
    >
      <header className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id={headingId} className="card-title">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-muted">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {action}
          {viewAllTo && (
            <Link
              to={viewAllTo}
              className="inline-flex items-center gap-0.5 rounded-lg text-sm font-semibold text-primary hover:text-primary-dark"
            >
              View All
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </header>
      {children}
    </section>
  )
}
