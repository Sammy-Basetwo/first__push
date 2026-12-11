import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import IconTile from './IconTile'
import StatusBadge from './StatusBadge'
import type { Book } from '../types'

/** Book tile used by AI search and recommendations. Links to the book detail page. */
export default function BookResultCard({ book }: { book: Book }) {
  const copies = book.availableCopies ?? 0
  const meta = [book.publisher, book.publishedYear].filter(Boolean).join(' · ')

  return (
    <Link
      to={`/catalog/${book.id}`}
      className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm transition hover:border-primary"
    >
      <div className="flex items-start justify-between gap-3">
        <IconTile icon={BookOpen} tone="cream" />
        <StatusBadge tone={copies > 0 ? 'success' : 'warning'}>
          {copies > 0 ? `${copies} available` : 'Unavailable'}
        </StatusBadge>
      </div>
      <h3 className="mt-4 line-clamp-2 text-base font-semibold">{book.title}</h3>
      {meta && <p className="mt-1 text-muted">{meta}</p>}
      {book.isbn && <p className="mt-2 text-xs text-muted">ISBN {book.isbn}</p>}
    </Link>
  )
}
