import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookPlus, Pencil, Search, Trash2 } from 'lucide-react'
import { bookKeys, deleteBook, listBooks } from '../../api/books'
import { categoryKeys, listCategories } from '../../api/categories'
import { getErrorMessage } from '../../api/client'
import Button from '../../components/Button'
import ConfirmDialog from '../../components/ConfirmDialog'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import Loading from '../../components/Loading'
import Pagination from '../../components/Pagination'
import { useToast } from '../../components/Toast'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import type { Book } from '../../types'
import BookFormModal from './BookFormModal'

const PAGE_SIZE = 10

/** null = closed, { book: null } = add, { book } = edit. */
type FormState = { book: Book | null } | null

export default function BooksAdminPage() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()

  const [search, setSearch] = useState('')
  const q = useDebouncedValue(search.trim(), 300)
  const [page, setPage] = useState(1)
  const [form, setForm] = useState<FormState>(null)
  const [toDelete, setToDelete] = useState<Book | null>(null)

  // The dashboard's "Add Book" button links here with ?new=1.
  useEffect(() => {
    if (params.get('new')) {
      setForm({ book: null })
      setParams({}, { replace: true })
    }
  }, [params, setParams])

  const listParams = { q: q || undefined, page, limit: PAGE_SIZE }
  const books = useQuery({
    queryKey: bookKeys.list(listParams),
    queryFn: () => listBooks(listParams),
    placeholderData: keepPreviousData,
  })
  const categories = useQuery({
    queryKey: categoryKeys.all,
    queryFn: listCategories,
    staleTime: 10 * 60 * 1000,
  })

  const remove = useMutation({
    mutationFn: deleteBook,
    onSuccess: () => {
      toast.success('Book deleted.')
      queryClient.invalidateQueries({ queryKey: bookKeys.all })
    },
    // 409: the book has active loans.
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setToDelete(null),
  })

  const items = books.data?.data ?? []
  const total = books.data?.meta?.total ?? items.length
  const categoryName = (id?: number | null) =>
    categories.data?.find((c) => c.id === id)?.name ?? '—'

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <label htmlFor="admin-book-search" className="sr-only">
            Search books
          </label>
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            id="admin-book-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search title, author or ISBN"
            className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-sm placeholder:text-muted"
          />
        </div>
        <Button onClick={() => setForm({ book: null })}>
          <BookPlus size={16} aria-hidden="true" />
          Add book
        </Button>
      </div>

      {books.isPending ? (
        <Loading variant="table" rows={6} label="Loading books" />
      ) : books.isError ? (
        <ErrorBox error={books.error} onRetry={() => books.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={BookPlus}
          title={q ? 'No books match your search' : 'No books yet'}
          description={q ? 'Try a different search.' : 'Add the first book to the catalog.'}
          action={
            !q ? <Button onClick={() => setForm({ book: null })}>Add book</Button> : undefined
          }
        />
      ) : (
        <>
          <div
            className={`overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm ${
              books.isPlaceholderData ? 'opacity-60' : ''
            }`}
          >
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Books in the catalog</caption>
              <thead>
                <tr className="border-b border-line text-muted">
                  {['Title', 'ISBN', 'Category', 'Copies', 'Actions'].map((h) => (
                    <th key={h} scope="col" className="label-caps px-4 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((book) => (
                  <tr key={book.id} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{book.title}</p>
                      {book.publisher && <p className="text-xs text-muted">{book.publisher}</p>}
                    </td>
                    <td className="px-4 py-3 text-muted">{book.isbn || '—'}</td>
                    <td className="px-4 py-3 text-muted">{categoryName(book.categoryId)}</td>
                    <td className="px-4 py-3">
                      {book.availableCopies ?? 0} / {book.totalCopies ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setForm({ book })}
                          aria-label={`Edit ${book.title}`}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setToDelete(book)}
                          aria-label={`Delete ${book.title}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} limit={PAGE_SIZE} total={total} onPageChange={setPage} />
        </>
      )}

      {form && (
        <BookFormModal
          key={form.book?.id ?? 'new'}
          book={form.book}
          onClose={() => setForm(null)}
        />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this book?"
        message={
          <>
            <strong className="text-fg">{toDelete?.title}</strong> will be removed from the
            catalog. A book with active loans cannot be deleted.
          </>
        }
        confirmLabel="Delete book"
        destructive
        loading={remove.isPending}
        onConfirm={() => toDelete?.id !== undefined && remove.mutate(toDelete.id)}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
