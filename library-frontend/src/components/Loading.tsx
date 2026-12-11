interface LoadingProps {
  /** "list" = rows inside a card, "cards" = a grid of stat cards, "table" = table rows. */
  variant?: 'list' | 'cards' | 'table'
  rows?: number
  /** Announced to screen readers. */
  label?: string
}

function ListSkeleton({ rows }: { rows: number }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0"
        >
          <div className="flex items-center gap-3">
            <span className="skeleton block h-10 w-10 shrink-0" />
            <div className="space-y-2">
              <span className="skeleton block h-4 w-40" />
              <span className="skeleton block h-3 w-28" />
            </div>
          </div>
          <span className="skeleton block h-5 w-16" />
        </div>
      ))}
    </div>
  )
}

function CardsSkeleton({ rows }: { rows: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
          <span className="skeleton block h-3 w-24" />
          <span className="skeleton mt-3 block h-10 w-20" />
        </div>
      ))}
    </div>
  )
}

function TableSkeleton({ rows }: { rows: number }) {
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-surface p-6 shadow-sm">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="skeleton block h-10 w-full" />
      ))}
    </div>
  )
}

/** Skeletons in the card style. Use while a query is loading. */
export default function Loading({
  variant = 'list',
  rows = 3,
  label = 'Loading',
}: LoadingProps) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {variant === 'cards' && <CardsSkeleton rows={rows} />}
      {variant === 'table' && <TableSkeleton rows={rows} />}
      {variant === 'list' && <ListSkeleton rows={rows} />}
    </div>
  )
}
