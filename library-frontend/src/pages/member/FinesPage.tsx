import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Receipt, Wallet } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { fineKeys, listMyFines } from '../../api/fines'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import IconTile from '../../components/IconTile'
import Loading from '../../components/Loading'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import { formatDate, formatKes } from '../../utils/format'
import type { Fine, FineStatus } from '../../types'
import PayFineModal from './PayFineModal'

const FILTERS: Array<{ value: FineStatus | ''; label: string }> = [
  { value: '', label: 'All' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'paid', label: 'Paid' },
]

const REASONS: Record<string, string> = {
  overdue: 'Overdue book',
  damage: 'Damaged book',
}

/** `history` = the Payment History page: settled fines only, no filter and no Pay button. */
export default function FinesPage({ history = false }: { history?: boolean }) {
  const { memberId } = useAuth()
  const id = memberId as number
  const [params, setParams] = useSearchParams()
  const [paying, setPaying] = useState<Fine | null>(null)

  const param = params.get('status')
  const filter: FineStatus | '' = history
    ? 'paid'
    : param === 'unpaid' || param === 'paid'
      ? param
      : ''

  // One query for all fines (shared with the dashboard); the filter is applied here.
  const fines = useQuery({
    queryKey: fineKeys.mine(id),
    queryFn: () => listMyFines(id),
  })

  const all = fines.data ?? []
  const unpaidTotal = all
    .filter((f) => f.status === 'unpaid')
    .reduce((sum, f) => sum + (f.amount ?? 0), 0)
  const visible = all
    .filter((f) => !filter || f.status === filter)
    .sort((a, b) => (b.issuedAt ?? '').localeCompare(a.issuedAt ?? ''))

  if (fines.isPending) return <Loading rows={4} label="Loading fines" />
  if (fines.isError) return <ErrorBox error={fines.error} onRetry={() => fines.refetch()} />

  return (
    <div className="space-y-6">
      {!history && (
        <StatCard
          label="Unpaid fines (KES)"
          value={formatKes(unpaidTotal)}
          hint={unpaidTotal > 0 ? 'Pay with M-Pesa below' : 'You owe nothing'}
          icon={Wallet}
          tone="accent"
        />
      )}

      {!history && (
        <div
          role="group"
          aria-label="Filter fines by status"
          className="inline-flex rounded-xl border border-line bg-surface p-1 shadow-sm"
        >
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setParams(f.value ? { status: f.value } : {}, { replace: true })}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                filter === f.value ? 'bg-brand-gradient text-white' : 'text-muted hover:text-fg'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={history ? 'No payments yet' : 'No fines'}
          description={
            history
              ? 'Fines you settle will be listed here.'
              : filter === 'unpaid'
                ? 'You have no unpaid fines.'
                : 'Nothing on your account. Keep returning books on time!'
          }
        />
      ) : (
        <ul className="rounded-2xl border border-line bg-surface px-6 shadow-sm">
          {visible.map((fine) => (
            <li
              key={fine.id}
              className="flex flex-col gap-3 border-b border-line py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <IconTile icon={Receipt} tone="cream" />
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {REASONS[fine.reason ?? ''] ?? 'Fine'}
                  </p>
                  <p className="text-xs text-muted">
                    Loan #{fine.loanId} · Issued {formatDate(fine.issuedAt)}
                    {fine.status === 'paid' && ` · Paid ${formatDate(fine.paidAt)}`}
                    {fine.mpesaReceipt && ` · Receipt ${fine.mpesaReceipt}`}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-bold">KES {formatKes(fine.amount)}</span>
                <StatusBadge status={fine.status} />
                {fine.status === 'unpaid' && !history && (
                  <Button
                    size="sm"
                    onClick={() => setPaying(fine)}
                    aria-label={`Pay fine of KES ${formatKes(fine.amount)}`}
                  >
                    Pay
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {paying && <PayFineModal key={paying.id} fine={paying} onClose={() => setPaying(null)} />}
    </div>
  )
}
