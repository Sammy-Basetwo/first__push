import { useQuery } from '@tanstack/react-query'
import {
  BookCheck,
  BookOpen,
  CalendarClock,
  Receipt,
  ThumbsUp,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { fineKeys, listMyFines } from '../../api/fines'
import { listLoans, loanKeys } from '../../api/loans'
import ButtonLink from '../../components/ButtonLink'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import HeroCard from '../../components/HeroCard'
import IconTile from '../../components/IconTile'
import RecommendedSection from '../../components/RecommendedSection'
import ListRow from '../../components/ListRow'
import SectionCard from '../../components/SectionCard'
import StatusBadge from '../../components/StatusBadge'
import { useBookTitle } from '../../hooks/useBook'
import { formatDate, formatKes } from '../../utils/format'
import type { Loan } from '../../types'
import LibrarianHome from '../librarian/LibrarianHome'

function RecentLoanRow({ loan }: { loan: Loan }) {
  const title = useBookTitle(loan.bookId)
  return (
    <ListRow
      icon={BookCheck}
      title={title}
      meta={`Borrowed ${formatDate(loan.borrowedAt)} · Due ${formatDate(loan.dueDate)}`}
      status={<StatusBadge status={loan.status} />}
      to={`/catalog/${loan.bookId}`}
    />
  )
}

const SERVICES: Array<{ to: string; label: string; icon: LucideIcon }> = [
  { to: '/catalog', label: 'Catalog', icon: BookOpen },
  { to: '/my/reservations', label: 'Reservations', icon: CalendarClock },
  { to: '/fines', label: 'Fines', icon: Receipt },
  { to: '/my/recommendations', label: 'Recommendations', icon: ThumbsUp },
]

function MemberHome() {
  const { memberId } = useAuth()
  const id = memberId as number

  const loans = useQuery({
    queryKey: loanKeys.list({ memberId: id, limit: 100 }),
    queryFn: () => listLoans({ memberId: id, limit: 100 }),
  })
  const fines = useQuery({
    queryKey: fineKeys.mine(id),
    queryFn: () => listMyFines(id),
  })

  const allLoans = loans.data?.data ?? []
  const active = allLoans.filter((l) => l.status === 'active').length
  const overdue = allLoans.filter((l) => l.status === 'overdue').length
  const unpaid = (fines.data ?? [])
    .filter((f) => f.status === 'unpaid')
    .reduce((sum, f) => sum + (f.amount ?? 0), 0)

  const loading = loans.isPending || fines.isPending
  const failed = loans.isError || fines.isError
  const needsAction = overdue > 0 || unpaid > 0

  const recent = [...allLoans]
    .sort((a, b) => (b.borrowedAt ?? '').localeCompare(a.borrowedAt ?? ''))
    .slice(0, 5)

  return (
    <div className="space-y-6">
      <HeroCard
        eyebrow="Library Account"
        brand="KISII UNIVERSITY"
        loading={loading}
        stats={[
          { label: 'Active loans', value: failed ? '—' : active },
          { label: 'Overdue', value: failed ? '—' : overdue },
          { label: 'Unpaid fines (KES)', value: failed ? '—' : formatKes(unpaid) },
          {
            label: 'Status',
            value: failed ? '—' : needsAction ? 'Action Needed' : 'Up to Date',
            tone: 'white',
            compact: true,
          },
        ]}
      >
        <ButtonLink to="/catalog" variant="gold">
          Browse
        </ButtonLink>
        <ButtonLink to="/my/loans" variant="darkOutline">
          My Loans
        </ButtonLink>
        <ButtonLink to="/fines" variant="darkOutline">
          Pay Fines
        </ButtonLink>
        <ButtonLink to="/fines/history" variant="darkOutline">
          History
        </ButtonLink>
      </HeroCard>

      {failed && (
        <ErrorBox
          error={loans.error ?? fines.error}
          onRetry={() => {
            if (loans.isError) loans.refetch()
            if (fines.isError) fines.refetch()
          }}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard title="Recent Loans" subtitle="Your latest borrowed books" viewAllTo="/my/loans">
          {loans.isPending ? (
            <div role="status" className="space-y-3">
              <span className="sr-only">Loading loans</span>
              {Array.from({ length: 3 }, (_, i) => (
                <span key={i} className="skeleton block h-12 w-full" />
              ))}
            </div>
          ) : loans.isError ? (
            <p className="text-muted">Could not load your loans.</p>
          ) : recent.length === 0 ? (
            <EmptyState
              title="No loans yet"
              description="Books you borrow will show up here."
              action={
                <ButtonLink to="/catalog" size="sm">
                  Browse catalog
                </ButtonLink>
              }
            />
          ) : (
            <div>
              {recent.map((loan) => (
                <RecentLoanRow key={loan.id} loan={loan} />
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Library Services" subtitle="Everything in one place">
          <ul className="grid grid-cols-2 gap-3">
            {SERVICES.map(({ to, label, icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex flex-col items-center gap-2 rounded-2xl border border-line p-4 text-center text-sm font-semibold transition hover:border-primary hover:bg-page"
                >
                  <IconTile icon={icon} tone="cream" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <RecommendedSection />
    </div>
  )
}

export default function HomePage() {
  const { role } = useAuth()
  if (role === 'librarian') return <LibrarianHome />
  return <MemberHome />
}
