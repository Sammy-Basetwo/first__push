import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookCheck } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { bookKeys } from '../../api/books'
import { getErrorMessage, getErrorStatus } from '../../api/client'
import { fineKeys } from '../../api/fines'
import { listLoans, loanKeys, renewLoan, returnLoan } from '../../api/loans'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import IconTile from '../../components/IconTile'
import Loading from '../../components/Loading'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import { useBookTitle } from '../../hooks/useBook'
import { formatDate } from '../../utils/format'
import type { Loan, LoanStatus } from '../../types'

const PAGE_SIZE = 10

const TABS: Array<{ value: LoanStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'returned', label: 'Returned' },
]

interface LoanRowProps {
  loan: Loan
  returning: boolean
  renewing: boolean
  onReturn: () => void
  onRenew: () => void
}

function LoanRow({ loan, returning, renewing, onReturn, onRenew }: LoanRowProps) {
  const title = useBookTitle(loan.bookId)
  const open = loan.status !== 'returned'
  const busy = returning || renewing

  return (
    <li className="flex flex-col gap-3 border-b border-line py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <IconTile icon={BookCheck} />
        <div className="min-w-0">
          <Link
            to={`/catalog/${loan.bookId}`}
            className="block truncate font-semibold hover:text-primary"
          >
            {title}
          </Link>
          <p className="text-xs text-muted">
            Borrowed {formatDate(loan.borrowedAt)} · Due {formatDate(loan.dueDate)}
            {loan.status === 'returned' && ` · Returned ${formatDate(loan.returnedAt)}`}
            {(loan.renewalCount ?? 0) > 0 && ` · Renewed ${loan.renewalCount}×`}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <StatusBadge status={loan.status} />
        {open && (
          <>
            <Button
              size="sm"
              variant="ghost"
              loading={renewing}
              disabled={busy}
              onClick={onRenew}
              aria-label={`Renew ${title}`}
            >
              Renew
            </Button>
            <Button
              size="sm"
              loading={returning}
              disabled={busy}
              onClick={onReturn}
              aria-label={`Return ${title}`}
            >
              Return
            </Button>
          </>
        )}
      </div>
    </li>
  )
}

export default function MyLoansPage() {
  const { memberId } = useAuth()
  const id = memberId as number
  const toast = useToast()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()

  const statusParam = params.get('status')
  const status: LoanStatus = TABS.some((t) => t.value === statusParam)
    ? (statusParam as LoanStatus)
    : 'active'
  const page = Math.max(1, Number(params.get('page')) || 1)

  const listParams = { memberId: id, status, page, limit: PAGE_SIZE }
  const loans = useQuery({
    queryKey: loanKeys.list(listParams),
    queryFn: () => listLoans(listParams),
    placeholderData: keepPreviousData,
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: loanKeys.all })
    queryClient.invalidateQueries({ queryKey: bookKeys.all }) // copies change
    queryClient.invalidateQueries({ queryKey: fineKeys.all }) // a late return can create a fine
  }

  const returnMutation = useMutation({
    mutationFn: returnLoan,
    onSuccess: () => {
      toast.success('Book returned. Thank you!')
      refresh()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const renewMutation = useMutation({
    mutationFn: renewLoan,
    onSuccess: (loan) => {
      toast.success(`Renewed. New due date: ${formatDate(loan.dueDate)}.`)
      refresh()
    },
    // 409: renewal limit reached, or someone else reserved the book.
    onError: (err) =>
      toast.error(
        getErrorStatus(err) === 409
          ? `Cannot renew: ${getErrorMessage(err)}`
          : getErrorMessage(err),
      ),
  })

  const items = loans.data?.data ?? []
  const total = loans.data?.meta?.total ?? items.length

  const selectTab = (value: LoanStatus) => setParams({ status: value }, { replace: true })

  return (
    <div>
      <div
        role="tablist"
        aria-label="Loan status"
        className="mb-4 inline-flex rounded-xl border border-line bg-surface p-1 shadow-sm"
      >
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`tab-${tab.value}`}
            aria-selected={status === tab.value}
            aria-controls="loans-panel"
            onClick={() => selectTab(tab.value)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              status === tab.value ? 'bg-brand-gradient text-white' : 'text-muted hover:text-fg'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="loans-panel" aria-labelledby={`tab-${status}`}>
        {loans.isPending ? (
          <Loading rows={4} label="Loading loans" />
        ) : loans.isError ? (
          <ErrorBox error={loans.error} onRetry={() => loans.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={BookCheck}
            title={`No ${status} loans`}
            description={
              status === 'active'
                ? 'Borrow a book from the catalog and it will appear here.'
                : status === 'overdue'
                  ? 'Nothing is overdue. Great job!'
                  : 'Books you return will be listed here.'
            }
          />
        ) : (
          <>
            <ul
              className={`rounded-2xl border border-line bg-surface px-6 shadow-sm ${
                loans.isPlaceholderData ? 'opacity-60' : ''
              }`}
            >
              {items.map((loan) => (
                <LoanRow
                  key={loan.id}
                  loan={loan}
                  returning={returnMutation.isPending && returnMutation.variables === loan.id}
                  renewing={renewMutation.isPending && renewMutation.variables === loan.id}
                  onReturn={() => returnMutation.mutate(loan.id)}
                  onRenew={() => renewMutation.mutate(loan.id)}
                />
              ))}
            </ul>
            <Pagination
              page={page}
              limit={PAGE_SIZE}
              total={total}
              onPageChange={(p) =>
                setParams({ status, ...(p > 1 && { page: String(p) }) }, { replace: true })
              }
            />
          </>
        )}
      </div>
    </div>
  )
}
