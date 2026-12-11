import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { BookOpen, Search, SearchX } from 'lucide-react'
import { bookKeys, listBooks } from '../../api/books'
import { categoryKeys, listCategories } from '../../api/categories'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import IconTile from '../../components/IconTile'
import Loading from '../../components/Loading'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import type { Book } from '../../types'

const PAGE_SIZE = 12

// The spec only says "field name, prefix - for descending", so these fields are a best guess.
const SORT_OPTIONS = [
  { value: '', label: 'Default order' },
  { value: 'title', label: 'Title A–Z' },
  { value: '-title', label: 'Title Z–A' },
  { value: '-publishedYear', label: 'Newest first' },
  { value: 'publishedYear', label: 'Oldest first' },
]

const FIELD =
  'w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm placeholder:text-muted'

function BookCard({ book, fromSearch }: { book: Book; fromSearch: string }) {
  const copies = book.availableCopies ?? 0
  const meta = [book.publisher, book.publishedYear].filter(Boolean).join(' · ')

  return (
    <Link
      to={`/catalog/${book.id}`}
      state={{ search: fromSearch }}
      className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm transition hover:border-primary"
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

export default function CatalogPage() {
  const location = useLocation()
  const [params, setParams] = useSearchParams()

  // The URL is the source of truth for filters.
  const q = params.get('q') ?? ''
  const categoryId = Number(params.get('categoryId')) || undefined
  const sort = params.get('sort') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)

  const [search, setSearch] = useState(q)
  const debouncedSearch = useDebouncedValue(search.trim(), 300)

  const update = useCallback(
    (changes: Record<string, string | undefined>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value)
            else next.delete(key)
          }
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  // Push the debounced search into the URL and go back to page 1.
  useEffect(() => {
    setParams(
      (prev) => {
        if ((prev.get('q') ?? '') === debouncedSearch) return prev
        const next = new URLSearchParams(prev)
        if (debouncedSearch) next.set('q', debouncedSearch)
        else next.delete('q')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }, [debouncedSearch, setParams])

  const categories = useQuery({
    queryKey: categoryKeys.all,
    queryFn: listCategories,
    staleTime: 10 * 60 * 1000,
  })

  const listParams = {
    q: q || undefined,
    categoryId,
    sort: sort || undefined,
    page,
    limit: PAGE_SIZE,
  }
  const books = useQuery({
    queryKey: bookKeys.list(listParams),
    queryFn: () => listBooks(listParams),
    placeholderData: keepPreviousData,
  })

  const items = books.data?.data ?? []
  const total = books.data?.meta?.total ?? items.length
  const hasFilters = Boolean(q || categoryId || sort)

  const clearFilters = () => {
    setSearch('')
    setParams({}, { replace: true })
  }

  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className="mb-6 grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm md:grid-cols-[1fr_200px_200px]"
      >
        <div className="relative">
          <label htmlFor="book-search" className="sr-only">
            Search books by title, author or ISBN
          </label>
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            id="book-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, author or ISBN"
            className={`${FIELD} pl-9`}
          />
        </div>

        <div>
          <label htmlFor="book-category" className="sr-only">
            Category
          </label>
          <select
            id="book-category"
            value={categoryId ?? ''}
            onChange={(e) => update({ categoryId: e.target.value || undefined, page: undefined })}
            disabled={categories.isPending}
            className={FIELD}
          >
            <option value="">All categories</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="book-sort" className="sr-only">
            Sort by
          </label>
          <select
            id="book-sort"
            value={sort}
            onChange={(e) => update({ sort: e.target.value || undefined, page: undefined })}
            className={FIELD}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </form>

      {books.isPending ? (
        <Loading variant="cards" rows={8} label="Loading books" />
      ) : books.isError ? (
        <ErrorBox error={books.error} onRetry={() => books.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No books found"
          description={
            hasFilters
              ? 'Try a different search or clear the filters.'
              : 'The catalog is empty for now.'
          }
          action={
            hasFilters ? (
              <Button variant="ghost" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <p className="mb-3 text-muted" aria-live="polite">
            {total} {total === 1 ? 'book' : 'books'}
          </p>
          <ul
            className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${
              books.isPlaceholderData ? 'opacity-60' : ''
            }`}
          >
            {items.map((book) => (
              <li key={book.id}>
                <BookCard book={book} fromSearch={location.search} />
              </li>
            ))}
          </ul>
          <Pagination
            page={page}
            limit={PAGE_SIZE}
            total={total}
            onPageChange={(p) => update({ page: p > 1 ? String(p) : undefined })}
          />
        </>
      )}
    </div>
  )
}
