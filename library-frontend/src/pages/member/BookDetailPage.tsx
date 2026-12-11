import { Link, useLocation, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, ArrowLeft, BookOpen, BookX } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { getErrorMessage } from '../../api/client'
import { authorKeys, listAuthors } from '../../api/authors'
import { bookKeys, getBook } from '../../api/books'
import { categoryKeys, listCategories } from '../../api/categories'
import { borrowBook, loanKeys } from '../../api/loans'
import { createReservation, reservationKeys } from '../../api/reservations'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import IconTile from '../../components/IconTile'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'

function DetailSkeleton() {
  return (
    <div
      role="status"
      className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
    >
      <span className="sr-only">Loading book</span>
      <div className="flex items-center gap-4">
        <span className="skeleton block h-10 w-10" />
        <span className="skeleton block h-6 w-64" />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="skeleton block h-10 w-full" />
        ))}
      </div>
    </div>
  )
}

function Fact({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <dt className="label-caps text-muted">{label}</dt>
      <dd className="mt-1 font-medium">{value || '—'}</dd>
    </div>
  )
}

export default function BookDetailPage() {
  const { bookId: bookIdParam } = useParams()
  const bookId = Number(bookIdParam)
  const location = useLocation()
  const backSearch = (location.state as { search?: string } | null)?.search ?? ''

  const { memberId, role } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const book = useQuery({
    queryKey: bookKeys.detail(bookId),
    queryFn: () => getBook(bookId),
    enabled: Number.isInteger(bookId) && bookId > 0,
  })

  // Book only holds authorIds and categoryId, so look the names up. Not blocking.
  const authors = useQuery({
    queryKey: authorKeys.list(1, 100),
    queryFn: () => listAuthors({ limit: 100 }),
    staleTime: 10 * 60 * 1000,
  })
  const categories = useQuery({
    queryKey: categoryKeys.all,
    queryFn: listCategories,
    staleTime: 10 * 60 * 1000,
  })

  const afterChange = () => {
    queryClient.invalidateQueries({ queryKey: bookKeys.all })
  }

  const borrow = useMutation({
    mutationFn: () => borrowBook({ bookId, memberId: memberId as number }),
    onSuccess: (loan) => {
      toast.success(`Borrowed. Due on ${new Date(loan.dueDate).toLocaleDateString()}.`)
      queryClient.invalidateQueries({ queryKey: loanKeys.all })
      afterChange()
    },
    // 409: no copies left, already borrowed, or blocked by unpaid fines. Refresh the copies.
    onError: afterChange,
  })

  const reserve = useMutation({
    mutationFn: () => createReservation({ bookId, memberId: memberId as number }),
    onSuccess: () => {
      toast.success('Reserved. We will notify you when it is ready.')
      queryClient.invalidateQueries({ queryKey: reservationKeys.all })
    },
  })

  const backLink = (
    <Link
      to={`/catalog${backSearch}`}
      className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      Back to catalog
    </Link>
  )

  if (!Number.isInteger(bookId) || bookId <= 0) {
    return (
      <>
        {backLink}
        <EmptyState icon={BookX} title="Book not found" description="This link is not valid." />
      </>
    )
  }

  if (book.isPending) return <DetailSkeleton />
  if (book.isError) {
    return (
      <>
        {backLink}
        <ErrorBox error={book.error} onRetry={() => book.refetch()} />
      </>
    )
  }

  const b = book.data
  const copies = b.availableCopies ?? 0
  const authorNames = (b.authorIds ?? []).map(
    (id) => authors.data?.data?.find((a) => a.id === id)?.name ?? `Author #${id}`,
  )
  const category = categories.data?.find((c) => c.id === b.categoryId)?.name

  const actionError = borrow.error ?? reserve.error

  return (
    <div>
      {backLink}
      <article className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <IconTile icon={BookOpen} tone="cream" />
            <div className="min-w-0">
              <h2 className="text-2xl font-bold">{b.title}</h2>
              {authorNames.length > 0 && (
                <p className="mt-1 text-muted">by {authorNames.join(', ')}</p>
              )}
            </div>
          </div>
          <StatusBadge tone={copies > 0 ? 'success' : 'warning'}>
            {copies > 0 ? `${copies} of ${b.totalCopies ?? copies} available` : 'Unavailable'}
          </StatusBadge>
        </header>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Fact label="Publisher" value={b.publisher} />
          <Fact label="Year" value={b.publishedYear} />
          <Fact label="Category" value={category} />
          <Fact label="ISBN" value={b.isbn} />
        </dl>

        {b.description && (
          <p className="mt-6 max-w-prose whitespace-pre-line text-sm leading-6">
            {b.description}
          </p>
        )}

        <div className="mt-8 border-t border-line pt-6">
          {actionError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{getErrorMessage(actionError)}</span>
            </div>
          )}

          {role === 'member' ? (
            copies > 0 ? (
              <Button
                loading={borrow.isPending}
                onClick={() => {
                  reserve.reset()
                  borrow.mutate()
                }}
              >
                Borrow this book
              </Button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="gold"
                  loading={reserve.isPending}
                  onClick={() => {
                    borrow.reset()
                    reserve.mutate()
                  }}
                >
                  Reserve this book
                </Button>
                <p className="text-muted">No copies are free right now.</p>
              </div>
            )
          ) : (
            <p className="text-muted">
              Librarians borrow and return books for members from All Loans.
            </p>
          )}
        </div>
      </article>
    </div>
  )
}
