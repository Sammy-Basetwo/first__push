import { useState, type FormEvent } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, PenLine } from 'lucide-react'
import { getErrorMessage } from '../../api/client'
import { authorKeys, createAuthor, listAuthors } from '../../api/authors'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import IconTile from '../../components/IconTile'
import Loading from '../../components/Loading'
import Pagination from '../../components/Pagination'
import TextField from '../../components/TextField'
import { useToast } from '../../components/Toast'

const PAGE_SIZE = 20

export default function AuthorsAdminPage() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [nameError, setNameError] = useState<string>()

  const authors = useQuery({
    queryKey: authorKeys.list(page, PAGE_SIZE),
    queryFn: () => listAuthors({ page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })

  const create = useMutation({
    mutationFn: createAuthor,
    onSuccess: () => {
      toast.success('Author added.')
      queryClient.invalidateQueries({ queryKey: authorKeys.all })
      setName('')
      setBio('')
    },
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setNameError('Enter a name.')
    if (name.trim().length > 150) return setNameError('Maximum 150 characters.')
    setNameError(undefined)
    create.mutate({ name: name.trim(), ...(bio.trim() && { bio: bio.trim() }) })
  }

  const items = authors.data?.data ?? []
  const total = authors.data?.meta?.total ?? items.length

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div>
        {authors.isPending ? (
          <Loading rows={4} label="Loading authors" />
        ) : authors.isError ? (
          <ErrorBox error={authors.error} onRetry={() => authors.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={PenLine}
            title="No authors yet"
            description="Add the first one with the form."
          />
        ) : (
          <>
            <ul
              className={`rounded-2xl border border-line bg-surface px-6 shadow-sm ${
                authors.isPlaceholderData ? 'opacity-60' : ''
              }`}
            >
              {items.map((a) => (
                <li
                  key={a.id}
                  className="flex items-start gap-3 border-b border-line py-4 last:border-b-0"
                >
                  <IconTile icon={PenLine} tone="cream" />
                  <div className="min-w-0">
                    <p className="font-semibold">{a.name}</p>
                    {a.bio && <p className="line-clamp-2 text-xs text-muted">{a.bio}</p>}
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={page} limit={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        className="h-fit space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-sm"
      >
        <h2 className="card-title">Add an author</h2>
        {create.isError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{getErrorMessage(create.error)}</span>
          </div>
        )}
        <TextField
          label="Name"
          required
          maxLength={150}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={nameError}
        />
        <div>
          <label htmlFor="author-bio" className="label-caps mb-1.5 block">
            Bio
          </label>
          <textarea
            id="author-bio"
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm"
          />
        </div>
        <Button type="submit" loading={create.isPending} className="w-full">
          Add author
        </Button>
      </form>
    </div>
  )
}
