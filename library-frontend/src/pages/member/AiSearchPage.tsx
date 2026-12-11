import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { SearchX, Sparkles } from 'lucide-react'
import { aiKeys, aiSearchBooks } from '../../api/ai'
import BookResultCard from '../../components/BookResultCard'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import Loading from '../../components/Loading'

const EXAMPLE = 'books about learning python for beginners'

/** Natural-language search: GET /ai/search?q=. The query lives in the URL (?q=). */
export default function AiSearchPage() {
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const [text, setText] = useState(q)

  const results = useQuery({
    queryKey: aiKeys.search(q),
    queryFn: () => aiSearchBooks(q),
    enabled: q.length > 0,
    retry: false, // a 503 should show the retry button right away
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = text.trim()
    setParams(next ? { q: next } : {}, { replace: true })
  }

  const books = results.data ?? []

  return (
    <div>
      <form
        role="search"
        onSubmit={submit}
        className="mb-6 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:flex-row"
      >
        <div className="relative flex-1">
          <label htmlFor="ai-search" className="sr-only">
            Describe the book you are looking for
          </label>
          <Sparkles
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-accent-dark"
          />
          <input
            id="ai-search"
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Try "${EXAMPLE}"`}
            className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-sm placeholder:text-muted"
          />
        </div>
        <Button type="submit" disabled={text.trim().length === 0} loading={results.isFetching}>
          Search
        </Button>
      </form>

      {q.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Describe what you want to read"
          description="Write it the way you would say it to a librarian, for example a topic, a level or a goal."
          action={
            <Button
              variant="ghost"
              onClick={() => {
                setText(EXAMPLE)
                setParams({ q: EXAMPLE }, { replace: true })
              }}
            >
              Try an example
            </Button>
          }
        />
      ) : results.isPending ? (
        <Loading variant="cards" rows={6} label="Searching the catalog" />
      ) : results.isError ? (
        <ErrorBox error={results.error} onRetry={() => results.refetch()} />
      ) : books.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No matching books"
          description="Try describing it another way, or browse the full catalog."
        />
      ) : (
        <>
          <p className="mb-3 text-muted" aria-live="polite">
            {books.length} {books.length === 1 ? 'match' : 'matches'} for “{q}”
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <li key={book.id}>
                <BookResultCard book={book} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
