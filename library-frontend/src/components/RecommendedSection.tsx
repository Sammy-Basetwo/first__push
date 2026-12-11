import { useQuery } from '@tanstack/react-query'
import { ThumbsUp } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { aiKeys, getBookRecommendations } from '../api/ai'
import { getErrorMessage } from '../api/client'
import Button from './Button'
import ListRow from './ListRow'
import SectionCard from './SectionCard'

/** "Recommended for you" on the member dashboard. Shows up to 4 books. */
export default function RecommendedSection() {
  const { memberId } = useAuth()
  const id = memberId as number

  const recs = useQuery({
    queryKey: aiKeys.recommendations(id),
    queryFn: () => getBookRecommendations(id),
    enabled: memberId !== null,
    retry: false,
  })
  const books = (recs.data ?? []).slice(0, 4)

  return (
    <SectionCard
      title="Recommended for you"
      subtitle="Picked from your borrowing history"
      viewAllTo="/my/recommendations"
    >
      {recs.isPending ? (
        <div role="status" className="space-y-3">
          <span className="sr-only">Loading recommendations</span>
          {Array.from({ length: 3 }, (_, i) => (
            <span key={i} className="skeleton block h-12 w-full" />
          ))}
        </div>
      ) : recs.isError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted">{getErrorMessage(recs.error)}</p>
          <Button size="sm" variant="ghost" onClick={() => recs.refetch()}>
            Try again
          </Button>
        </div>
      ) : books.length === 0 ? (
        <p className="text-muted">Borrow a few books and we will suggest what to read next.</p>
      ) : (
        <div>
          {books.map((book) => (
            <ListRow
              key={book.id}
              icon={ThumbsUp}
              iconTone="cream"
              title={book.title}
              meta={[book.publisher, book.publishedYear].filter(Boolean).join(' · ')}
              to={`/catalog/${book.id}`}
            />
          ))}
        </div>
      )}
    </SectionCard>
  )
}
