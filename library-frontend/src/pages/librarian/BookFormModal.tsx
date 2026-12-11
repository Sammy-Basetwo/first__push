import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Sparkles, Wand2 } from 'lucide-react'
import { authorKeys, listAuthors } from '../../api/authors'
import { bookKeys, createBook, replaceBook } from '../../api/books'
import { categoryKeys, listCategories } from '../../api/categories'
import { suggestBookCategories } from '../../api/ai'
import { getErrorMessage } from '../../api/client'
import { lookupBookByIsbn } from '../../api/external'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import TextField from '../../components/TextField'
import { useToast } from '../../components/Toast'
import type { Book, BookInput } from '../../types'

const FIELD =
  'w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm placeholder:text-muted'

type Errors = Partial<Record<'title' | 'isbn' | 'publisher' | 'publishedYear' | 'totalCopies', string>>

interface BookFormModalProps {
  /** null = add a new book, a Book = edit it. */
  book: Book | null
  onClose: () => void
}

/** One form for both create (POST) and edit (PUT). Mount with key so it starts clean. */
export default function BookFormModal({ book, onClose }: BookFormModalProps) {
  const editing = book !== null
  const toast = useToast()
  const queryClient = useQueryClient()

  const [isbn, setIsbn] = useState(book?.isbn ?? '')
  const [title, setTitle] = useState(book?.title ?? '')
  const [description, setDescription] = useState(book?.description ?? '')
  const [publisher, setPublisher] = useState(book?.publisher ?? '')
  const [publishedYear, setPublishedYear] = useState(
    book?.publishedYear ? String(book.publishedYear) : '',
  )
  const [categoryId, setCategoryId] = useState(book?.categoryId ? String(book.categoryId) : '')
  const [authorIds, setAuthorIds] = useState<number[]>(book?.authorIds ?? [])
  const [totalCopies, setTotalCopies] = useState(String(book?.totalCopies ?? 1))
  const [errors, setErrors] = useState<Errors>({})

  const categories = useQuery({
    queryKey: categoryKeys.all,
    queryFn: listCategories,
    staleTime: 10 * 60 * 1000,
  })
  const authors = useQuery({
    queryKey: authorKeys.list(1, 100),
    queryFn: () => listAuthors({ limit: 100 }),
    staleTime: 10 * 60 * 1000,
  })
  const authorList = authors.data?.data ?? []

  /* ---- Auto-fill from ISBN ---- */
  const lookup = useMutation({
    mutationFn: lookupBookByIsbn,
    onSuccess: (found) => {
      if (found.title) setTitle(found.title)
      if (found.description) setDescription(found.description)
      if (found.publisher) setPublisher(found.publisher)
      if (found.publishedYear) setPublishedYear(String(found.publishedYear))
      if (found.categoryId) setCategoryId(String(found.categoryId))
      if (found.authorIds?.length) setAuthorIds(found.authorIds)
      toast.success('Details filled in. Please check them before saving.')
    },
  })

  const onAutoFill = () => {
    const value = isbn.trim()
    if (!value) {
      setErrors((prev) => ({ ...prev, isbn: 'Enter an ISBN first.' }))
      return
    }
    setErrors((prev) => ({ ...prev, isbn: undefined }))
    lookup.mutate(value)
  }

  /* ---- Suggest category (AI) ---- */
  const suggest = useMutation({ mutationFn: suggestBookCategories })

  const onSuggest = () => {
    if (!title.trim()) {
      setErrors((prev) => ({ ...prev, title: 'Enter a title first.' }))
      return
    }
    setErrors((prev) => ({ ...prev, title: undefined }))
    const authorNames = authorList.filter((a) => authorIds.includes(a.id ?? -1)).map((a) => a.name)
    suggest.mutate({
      title: title.trim(),
      ...(description.trim() && { description: description.trim() }),
      ...(publisher.trim() && { publisher: publisher.trim() }),
      ...(authorNames.length > 0 && { authorNames }),
    })
  }

  /* ---- Save ---- */
  const save = useMutation({
    mutationFn: (input: BookInput) => (editing ? replaceBook(book.id, input) : createBook(input)),
    onSuccess: () => {
      toast.success(editing ? 'Book updated.' : 'Book added.')
      queryClient.invalidateQueries({ queryKey: bookKeys.all })
      onClose()
    },
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!title.trim()) next.title = 'Enter a title.'
    else if (title.trim().length > 255) next.title = 'Maximum 255 characters.'
    if (isbn.trim().length > 20) next.isbn = 'Maximum 20 characters.'
    if (publisher.trim().length > 150) next.publisher = 'Maximum 150 characters.'
    if (publishedYear.trim() && !/^\d{1,4}$/.test(publishedYear.trim())) {
      next.publishedYear = 'Enter a year like 1958.'
    }
    if (!/^\d+$/.test(totalCopies.trim())) next.totalCopies = 'Enter 0 or more copies.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    save.mutate({
      title: title.trim(),
      ...(isbn.trim() && { isbn: isbn.trim() }),
      ...(description.trim() && { description: description.trim() }),
      ...(publisher.trim() && { publisher: publisher.trim() }),
      ...(publishedYear.trim() && { publishedYear: Number(publishedYear) }),
      categoryId: categoryId ? Number(categoryId) : null,
      authorIds,
      totalCopies: Number(totalCopies),
    })
  }

  const toggleAuthor = (id: number) =>
    setAuthorIds((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]))

  return (
    <Modal
      size="lg"
      title={editing ? 'Edit book' : 'Add a book'}
      onClose={onClose}
      dismissable={!save.isPending}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {save.isError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{getErrorMessage(save.error)}</span>
          </div>
        )}

        <div>
          <TextField
            label="ISBN"
            maxLength={20}
            value={isbn}
            onChange={(e) => {
              setIsbn(e.target.value)
              lookup.reset()
            }}
            error={errors.isbn}
            action={
              <Button
                variant="ghost"
                onClick={onAutoFill}
                loading={lookup.isPending}
                aria-label="Auto-fill book details from the ISBN"
              >
                <Wand2 size={16} aria-hidden="true" />
                Auto-fill
              </Button>
            }
          />
          {lookup.isError && (
            <p role="alert" className="mt-1 text-xs text-danger-fg">
              {getErrorMessage(lookup.error)}
            </p>
          )}
        </div>

        <TextField
          label="Title"
          required
          maxLength={255}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errors.title}
        />

        <div>
          <label htmlFor="book-description" className="label-caps mb-1.5 block">
            Description
          </label>
          <textarea
            id="book-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={FIELD}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            label="Publisher"
            maxLength={150}
            value={publisher}
            onChange={(e) => setPublisher(e.target.value)}
            error={errors.publisher}
          />
          <TextField
            label="Year"
            inputMode="numeric"
            placeholder="1958"
            value={publishedYear}
            onChange={(e) => setPublishedYear(e.target.value)}
            error={errors.publishedYear}
          />
          <TextField
            label="Total copies"
            inputMode="numeric"
            required
            value={totalCopies}
            onChange={(e) => setTotalCopies(e.target.value)}
            error={errors.totalCopies}
          />
        </div>

        <div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="book-category" className="label-caps mb-1.5 block">
                Category
              </label>
              <select
                id="book-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={FIELD}
              >
                <option value="">No category</option>
                {categories.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <Button
              variant="ghost"
              onClick={onSuggest}
              loading={suggest.isPending}
              aria-label="Suggest a category with AI"
            >
              <Sparkles size={16} aria-hidden="true" />
              {suggest.isError ? 'Try again' : 'Suggest category'}
            </Button>
          </div>

          <div aria-live="polite" className="mt-2">
            {suggest.isError && (
              <p role="alert" className="text-xs text-danger-fg">
                {getErrorMessage(suggest.error)}
              </p>
            )}
            {suggest.data &&
              (suggest.data.suggestions.length === 0 ? (
                <p className="text-xs text-muted">No suggestions for this book.</p>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted">Suggestions (click to apply):</span>
                  {suggest.data.suggestions.map((s) => (
                    <button
                      key={s.categoryId}
                      type="button"
                      aria-pressed={categoryId === String(s.categoryId)}
                      onClick={() => setCategoryId(String(s.categoryId))}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        categoryId === String(s.categoryId)
                          ? 'border-primary bg-primary text-white'
                          : 'border-line bg-surface hover:border-primary'
                      }`}
                    >
                      {s.name ?? `Category #${s.categoryId}`} · {Math.round(s.confidence * 100)}%
                    </button>
                  ))}
                </div>
              ))}
          </div>
        </div>

        <fieldset>
          <legend className="label-caps mb-1.5">Authors</legend>
          {authors.isPending ? (
            <span className="skeleton block h-16 w-full" />
          ) : authors.isError ? (
            <p className="text-xs text-danger-fg">Could not load authors.</p>
          ) : authorList.length === 0 ? (
            <p className="text-xs text-muted">No authors yet. Add some under Authors first.</p>
          ) : (
            <div className="grid max-h-40 gap-1 overflow-y-auto rounded-xl border border-line p-3 sm:grid-cols-2">
              {authorList.map((a) => (
                <label key={a.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={authorIds.includes(a.id as number)}
                    onChange={() => toggleAuthor(a.id as number)}
                  />
                  {a.name}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <div className="flex justify-end gap-3 border-t border-line pt-4">
          <Button variant="ghost" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {editing ? 'Save changes' : 'Add book'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
