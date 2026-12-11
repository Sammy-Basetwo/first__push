import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, ArrowLeftRight, BookPlus } from 'lucide-react'
import { bookKeys, listBooks } from '../../api/books'
import { getErrorMessage, getErrorStatus } from '../../api/client'
import { fineKeys } from '../../api/fines'
import { borrowBook, listLoans, loanKeys, renewLoan, returnLoan } from '../../api/loans'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import Loading from '../../components/Loading'
import MemberSelect from '../../components/MemberSelect'
import Modal from '../../components/Modal'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import { useBookTitle } from '../../hooks/useBook'
import { useMemberDirectory } from '../../hooks/useMemberDirectory'
import { formatDate } from '../../utils/format'
import type { Loan, LoanStatus } from '../../types'

const PAGE_SIZE = 10

const FILTERS: Array<{ value: LoanStatus | ''; label: string }> = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'returned', label: 'Returned' },
]

/* ---------------- Borrow on behalf of a member ---------------- */

function BorrowForMemberModal({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [memberId, setMemberId] = useState('')
  const [bookId, setBookId] = useState('')
  const [errors, setErrors] = useState<{ memberId?: string; bookId?: string }>({})

  // First 100 books. The spec has no "available only" filter, so filter here.
  const books = useQuery({
    queryKey: bookKeys.list({ limit: 100 }),
    queryFn: () => listBooks({ limit: 100 }),
    staleTime: 60 * 1000,
  })
  const available = (books.data?.data ?? []).filter((b) => (b.availableCopies ?? 0) > 0)

  const borrow = useMutation({
    mutationFn: borrowBook,
    onSuccess: (loan) => {
      toast.success(`Loan created. Due on ${formatDate(loan.dueDate)}.`)
      queryClient.invalidateQueries({ queryKey: loanKeys.all })
      queryClient.invalidateQueries({ queryKey: bookKeys.all })
      onClose()
    },
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!memberId) next.memberId = 'Choose a member.'
    if (!bookId) next.bookId = 'Choose a book.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    borrow.mutate({ memberId: Number(memberId), bookId: Number(bookId) })
  }

  return (
    <Modal title="Borrow for a member" onClose={onClose} dismissable={!borrow.isPending}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {borrow.isError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{getErrorMessage(borrow.error)}</span>
          </div>
        )}

        <MemberSelect
          label="Member"
          required
          value={memberId}
          onChange={setMemberId}
          error={errors.memberId}
        />

        <div>
          <label htmlFor="borrow-book" className="label-caps mb-1.5 block">
            Book <span aria-hidden="true">*</span>
          </label>
          <select
            id="borrow-book"
            value={bookId}
            onChange={(e) => setBookId(e.target.value)}
            disabled={books.isPending}
            aria-invalid={errors.bookId ? true : undefined}
            className={`w-full rounded-xl border bg-surface px-3 py-2.5 text-sm ${
              errors.bookId ? 'border-danger-fg' : 'border-line'
            }`}
          >
            <option value="">{books.isPending ? 'Loading books…' : 'Select a book'}</option>
            {available.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title} ({b.availableCopies} available)
              </option>
            ))}
          </select>
          {books.isError && <p className="mt-1 text-xs text-danger-fg">Could not load books.</p>}
          {errors.bookId && <p className="mt-1 text-xs text-danger-fg">{errors.bookId}</p>}
          <p className="mt-1 text-xs text-muted">Shows the first 100 books that have free copies.</p>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={borrow.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={borrow.isPending}>
            Borrow
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/* ---------------- Table row ---------------- */

interface RowProps {
  loan: Loan
  memberName: string
  returning: boolean
  renewing: boolean
  onReturn: () => void
  onRenew: () => void
}

function LoanTableRow({ loan, memberName, returning, renewing, onReturn, onRenew }: RowProps) {
  const title = useBookTitle(loan.bookId)
  const open = loan.status !== 'returned'
  const busy = returning || renewing

  return (
    <tr className="border-b border-line last:border-b-0">
      <td className="px-4 py-3">
        <Link to={`/catalog/${loan.bookId}`} className="font-semibold hover:text-primary">
          {title}
        </Link>
        <p className="text-xs text-muted">Loan #{loan.id}</p>
      </td>
      <td className="px-4 py-3 text-muted">{memberName}</td>
      <td className="px-4 py-3 text-muted">{formatDate(loan.borrowedAt)}</td>
      <td className="px-4 py-3 text-muted">{formatDate(loan.dueDate)}</td>
      <td className="px-4 py-3">
        <StatusBadge status={loan.status} />
      </td>
      <td className="px-4 py-3">
        {open && (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="ghost"
              loading={renewing}
              disabled={busy}
              onClick={onRenew}
              aria-label={`Renew ${title} for ${memberName}`}
            >
              Renew
            </Button>
            <Button
              size="sm"
              loading={returning}
              disabled={busy}
              onClick={onReturn}
              aria-label={`Return ${title} for ${memberName}`}
            >
              Return
            </Button>
          </div>
        )}
      </td>
    </tr>
  )
}

/* ---------------- Page ---------------- */

export default function AllLoansPage() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const [borrowOpen, setBorrowOpen] = useState(false)
  const { nameOf } = useMemberDirectory()

  const statusParam = params.get('status')
  const status = FILTERS.some((f) => f.value === statusParam) ? (statusParam as LoanStatus | '') : ''
  const memberId = Number(params.get('memberId')) || undefined
  const page = Math.max(1, Number(params.get('page')) || 1)

  const update = (changes: Record<string, string | undefined>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(changes)) {
          if (v) next.set(k, v)
          else next.delete(k)
        }
        return next
      },
      { replace: true },
    )

  const listParams = {
    status: status || undefined,
    memberId,
    page,
    limit: PAGE_SIZE,
  }
  const loans = useQuery({
    queryKey: loanKeys.list(listParams),
    queryFn: () => listLoans(listParams),
    placeholderData: keepPreviousData,
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: loanKeys.all })
    queryClient.invalidateQueries({ queryKey: bookKeys.all })
    queryClient.invalidateQueries({ queryKey: fineKeys.all })
  }

  const returnMutation = useMutation({
    mutationFn: returnLoan,
    onSuccess: () => {
      toast.success('Book returned.')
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
    onError: (err) =>
      toast.error(
        getErrorStatus(err) === 409 ? `Cannot renew: ${getErrorMessage(err)}` : getErrorMessage(err),
      ),
  })

  const items = loans.data?.data ?? []
  const total = loans.data?.meta?.total ?? items.length

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div
            role="group"
            aria-label="Filter loans by status"
            className="inline-flex rounded-xl border border-line bg-surface p-1 shadow-sm"
          >
            {FILTERS.map((f) => (
              <button
                key={f.label}
                type="button"
                aria-pressed={status === f.value}
                onClick={() => update({ status: f.value || undefined, page: undefined })}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  status === f.value ? 'bg-brand-gradient text-white' : 'text-muted hover:text-fg'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="w-64 max-w-full">
            <MemberSelect
              label="Filter by member"
              hideLabel
              emptyLabel="All members"
              value={memberId ? String(memberId) : ''}
              onChange={(v) => update({ memberId: v || undefined, page: undefined })}
            />
          </div>
        </div>
        <Button onClick={() => setBorrowOpen(true)}>
          <BookPlus size={16} aria-hidden="true" />
          Borrow for member
        </Button>
      </div>

      {loans.isPending ? (
        <Loading variant="table" rows={6} label="Loading loans" />
      ) : loans.isError ? (
        <ErrorBox error={loans.error} onRetry={() => loans.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No loans found"
          description="Try a different filter, or create a loan for a member."
        />
      ) : (
        <>
          <div
            className={`overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm ${
              loans.isPlaceholderData ? 'opacity-60' : ''
            }`}
          >
            <table className="w-full min-w-[800px] text-left text-sm">
              <caption className="sr-only">Loans</caption>
              <thead>
                <tr className="border-b border-line text-muted">
                  {['Book', 'Member', 'Borrowed', 'Due', 'Status', 'Actions'].map((h) => (
                    <th key={h} scope="col" className="label-caps px-4 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((loan) => (
                  <LoanTableRow
                    key={loan.id}
                    loan={loan}
                    memberName={nameOf(loan.memberId)}
                    returning={returnMutation.isPending && returnMutation.variables === loan.id}
                    renewing={renewMutation.isPending && renewMutation.variables === loan.id}
                    onReturn={() => returnMutation.mutate(loan.id)}
                    onRenew={() => renewMutation.mutate(loan.id)}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            limit={PAGE_SIZE}
            total={total}
            onPageChange={(p) => update({ page: p > 1 ? String(p) : undefined })}
          />
        </>
      )}

      {borrowOpen && <BorrowForMemberModal onClose={() => setBorrowOpen(false)} />}
    </div>
  )
}
