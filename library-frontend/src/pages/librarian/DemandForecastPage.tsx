import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Info, TrendingUp } from 'lucide-react'
import { aiKeys, forecastBookDemand } from '../../api/ai'
import { categoryKeys, listCategories } from '../../api/categories'
import BookTitle from '../../components/BookTitle'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import Loading from '../../components/Loading'
import StatusBadge from '../../components/StatusBadge'
import { formatDate } from '../../utils/format'

const FIELD =
  'w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm placeholder:text-muted'

const DEFAULT_HORIZON = 30

/** Librarian demand forecast: GET /ai/forecast/demand. Advisory only. */
export default function DemandForecastPage() {
  // What is typed in the form vs what was applied to the query.
  const [categoryInput, setCategoryInput] = useState('')
  const [horizonInput, setHorizonInput] = useState(String(DEFAULT_HORIZON))
  const [applied, setApplied] = useState<{ categoryId?: number; horizonDays: number }>({
    horizonDays: DEFAULT_HORIZON,
  })

  const horizonNumber = Number(horizonInput)
  const horizonError =
    !Number.isInteger(horizonNumber) || horizonNumber < 1 || horizonNumber > 365
      ? 'Enter a whole number from 1 to 365.'
      : undefined

  const categories = useQuery({
    queryKey: categoryKeys.all,
    queryFn: listCategories,
    staleTime: 10 * 60 * 1000,
  })

  const forecast = useQuery({
    queryKey: aiKeys.forecast(applied.categoryId, applied.horizonDays),
    queryFn: () => forecastBookDemand(applied),
    retry: false,
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (horizonError) return
    setApplied({ categoryId: Number(categoryInput) || undefined, horizonDays: horizonNumber })
  }

  // Highest estimated demand first.
  const rows = [...(forecast.data ?? [])].sort((a, b) => b.estimatedLoans - a.estimatedLoans)

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm"
      >
        <StatusBadge tone="warning">Advisory only</StatusBadge>
        <p className="flex items-start gap-1.5 text-muted">
          <Info size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          Estimates help you plan. They never change stock or orders on their own.
        </p>
      </div>

      <form
        onSubmit={submit}
        className="grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm md:grid-cols-[1fr_200px_auto] md:items-start"
      >
        <div>
          <label htmlFor="forecast-category" className="label-caps mb-1.5 block">
            Category
          </label>
          <select
            id="forecast-category"
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value)}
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
          <label htmlFor="forecast-horizon" className="label-caps mb-1.5 block">
            Horizon (days)
          </label>
          <input
            id="forecast-horizon"
            type="number"
            inputMode="numeric"
            min={1}
            max={365}
            value={horizonInput}
            onChange={(e) => setHorizonInput(e.target.value)}
            aria-invalid={horizonError ? true : undefined}
            aria-describedby={horizonError ? 'forecast-horizon-error' : undefined}
            className={`${FIELD} ${horizonError ? 'border-danger-fg' : ''}`}
          />
          {horizonError && (
            <p id="forecast-horizon-error" className="mt-1 text-xs text-danger-fg">
              {horizonError}
            </p>
          )}
        </div>

        <Button
          type="submit"
          className="md:mt-[26px]"
          disabled={Boolean(horizonError)}
          loading={forecast.isFetching && !forecast.isPending}
        >
          Update forecast
        </Button>
      </form>

      {forecast.isPending ? (
        <Loading variant="table" rows={6} label="Loading forecast" />
      ) : forecast.isError ? (
        <ErrorBox error={forecast.error} onRetry={() => forecast.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No forecast available"
          description="Try another category or a longer horizon."
        />
      ) : (
        <div
          className={`overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm ${
            forecast.isFetching ? 'opacity-60' : ''
          }`}
        >
          <table className="w-full min-w-[560px] text-left text-sm">
            <caption className="sr-only">
              Estimated loans per book for the next {applied.horizonDays} days, highest first.
              Advisory only.
            </caption>
            <thead>
              <tr className="border-b border-line text-muted">
                <th scope="col" className="label-caps px-4 py-3">
                  Book
                </th>
                <th scope="col" className="label-caps px-4 py-3">
                  Period
                </th>
                <th scope="col" className="label-caps px-4 py-3 text-right">
                  Estimated loans
                </th>
                <th scope="col" className="label-caps px-4 py-3 text-right">
                  Confidence
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={`${row.bookId}-${row.forecastPeriod}`}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="px-4 py-3 font-semibold">
                    <BookTitle bookId={row.bookId} />
                  </td>
                  <td className="px-4 py-3 text-muted">{formatDate(row.forecastPeriod)}</td>
                  <td className="px-4 py-3 text-right font-bold text-accent-dark">
                    {Number(row.estimatedLoans.toFixed(1))}
                  </td>
                  <td className="px-4 py-3 text-right text-muted">
                    {row.confidence === undefined
                      ? '—'
                      : `${Math.round(row.confidence * 100)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
