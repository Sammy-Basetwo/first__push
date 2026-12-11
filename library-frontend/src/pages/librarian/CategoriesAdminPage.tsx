import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Tags } from 'lucide-react'
import { getErrorMessage } from '../../api/client'
import { categoryKeys, createCategory, listCategories } from '../../api/categories'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import IconTile from '../../components/IconTile'
import Loading from '../../components/Loading'
import TextField from '../../components/TextField'
import { useToast } from '../../components/Toast'

export default function CategoriesAdminPage() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [nameError, setNameError] = useState<string>()

  const categories = useQuery({ queryKey: categoryKeys.all, queryFn: listCategories })

  const create = useMutation({
    mutationFn: createCategory,
    onSuccess: () => {
      toast.success('Category added.')
      queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      setName('')
      setDescription('')
    },
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setNameError('Enter a name.')
    if (name.trim().length > 100) return setNameError('Maximum 100 characters.')
    setNameError(undefined)
    create.mutate({
      name: name.trim(),
      ...(description.trim() && { description: description.trim() }),
    })
  }

  const items = categories.data ?? []

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div>
        {categories.isPending ? (
          <Loading rows={4} label="Loading categories" />
        ) : categories.isError ? (
          <ErrorBox error={categories.error} onRetry={() => categories.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Tags}
            title="No categories yet"
            description="Add the first one with the form."
          />
        ) : (
          <ul className="rounded-2xl border border-line bg-surface px-6 shadow-sm">
            {items.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-3 border-b border-line py-4 last:border-b-0"
              >
                <IconTile icon={Tags} tone="cream" />
                <div className="min-w-0">
                  <p className="font-semibold">{c.name}</p>
                  {c.description && <p className="text-xs text-muted">{c.description}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        className="h-fit space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-sm"
      >
        <h2 className="card-title">Add a category</h2>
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
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={nameError}
        />
        <div>
          <label htmlFor="category-description" className="label-caps mb-1.5 block">
            Description
          </label>
          <textarea
            id="category-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm"
          />
        </div>
        <Button type="submit" loading={create.isPending} className="w-full">
          Add category
        </Button>
      </form>
    </div>
  )
}
