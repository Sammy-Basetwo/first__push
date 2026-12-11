import { useQuery } from '@tanstack/react-query'
import { ThumbsUp } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { aiKeys, getBookRecommendations } from '../../api/ai'
import BookResultCard from '../../components/BookResultCard'
import ButtonLink from '../../components/ButtonLink'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import Loading from '../../components/Loading'

/** Full list: GET /ai/recommendations/{memberId}, memberId from the auth context. */
export default function RecommendationsPage() {
  const { memberId } = useAuth()
  const id = memberId as number

  const recs = useQuery({
    queryKey: aiKeys.recommendations(id),
    queryFn: () => getBookRecommendations(id),
    enabled: memberId !== null,
    retry: false,
  })

  if (recs.isPending) return <Loading variant="cards" rows={6} label="Loading recommendations" />
  if (recs.isError) return <ErrorBox error={recs.error} onRetry={() => recs.refetch()} />

  const books = recs.data ?? []
  if (books.length === 0) {
    return (
      <EmptyState
        icon={ThumbsUp}
        title="No recommendations yet"
        description="Borrow a few books and we will suggest what to read next."
        action={<ButtonLink to="/catalog">Browse catalog</ButtonLink>}
      />
    )
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {books.map((book) => (
        <li key={book.id}>
          <BookResultCard book={book} />
        </li>
      ))}
    </ul>
  )
}
