import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeftRight,
  BookPlus,
  Calculator,
  PenLine,
  Tags,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { bookKeys, listBooks } from '../../api/books'
import { fetchAllPages } from '../../api/paging'
import { listFines } from '../../api/fines'
import { listLoans, loanKeys } from '../../api/loans'
import ButtonLink from '../../components/ButtonLink'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import HeroCard from '../../components/HeroCard'
import IconTile from '../../components/IconTile'
import ListRow from '../../components/ListRow'
import SectionCard from '../../components/SectionCard'
import StatusBadge from '../../components/StatusBadge'
import { useBookTitle } from '../../hooks/useBook'
import { formatDate, formatKes } from '../../utils/format'
import type { Loan } from '../../types'

const TOOLS: Array<{ to: string; label: string; icon: LucideIcon }> = [
  { to: '/librarian/books', label: 'Books', icon: BookPlus },
  { to: '/librarian/members', label: 'Members', icon: Users },
  { to: '/librarian/loans', label: 'All Loans', icon: ArrowLeftRight },
  { to: '/librarian/fines-calculator', label: 'Fines Calculator', icon: Calculator },
  { to: '/librarian/categories', label: 'Categories', icon: Tags },
  { to: '/librarian/authors', label: 'Authors', icon: PenLine },
]

function LoanRow({ loan }: { loan: Loan }) {
  const title = useBookTitle(loan.bookId)
  return (
    <ListRow
      icon={ArrowLeftRight}
      title={title}
      meta={`Member #${loan.memberId} · Due ${formatDate(loan.dueDate)}`}
      status={<StatusBadge status={loan.status} />}
    />
  )
}

export default function LibrarianHome() {
  // limit=1 is enough: we only need meta.total.
  const books = useQuery({
    queryKey: bookKeys.list({ limit: 1 }),
    queryFn: () => listBooks({ limit: 1 }),
  })
  const active = useQuery({
    queryKey: loanKeys.list({ status: 'active', limit: 1 }),
    queryFn: () => listLoans({ status: 'active', limit: 1 }),
  })
  const overdue = useQuery({
    queryKey: loanKeys.list({ status: 'overdue', limit: 1 }),
    queryFn: () => listLoans({ status: 'overdue', limit: 1 }),
  })
  const unpaid = useQuery({
    queryKey: ['fines', 'all-unpaid'],
    queryFn: () => fetchAllPages((page, limit) => listFines({ status: 'unpaid', page, limit })),
  })
  const recent = useQuery({
    queryKey: loanKeys.list({ limit: 20 }),
    queryFn: () => listLoans({ limit: 20 }),
  })

  const queries = [books, active, overdue, unpaid]
  const loading = queries.some((q) => q.isPending)
  const failed = queries.find((q) => q.isError)

  const count = (q: typeof books | typeof active) => q.data?.meta?.total ?? q.data?.data?.length ?? 0
  const unpaidTotal = (unpaid.data ?? []).reduce((sum, f) => sum + (f.amount ?? 0), 0)
  const dash = (value: string | number) => (failed ? '—' : value)

  const latest = [...(recent.data?.data ?? [])]
    .sort((a, b) => (b.borrowedAt ?? '').localeCompare(a.borrowedAt ?? ''))
    .slice(0, 5)

  return (
    <div className="space-y-6">
      <HeroCard
        eyebrow="Library Overview"
        brand="KISII UNIVERSITY"
        loading={loading && !failed}
        stats={[
          { label: 'Total books', value: dash(count(books)) },
          { label: 'Active loans', value: dash(count(active)) },
          { label: 'Overdue loans', value: dash(count(overdue)) },
          { label: 'Unpaid fines (KES)', value: dash(formatKes(unpaidTotal)) },
        ]}
      >
        <ButtonLink to="/librarian/books?new=1" variant="gold">
          Add Book
        </ButtonLink>
        <ButtonLink to="/librarian/members?new=1" variant="darkOutline">
          Register Member
        </ButtonLink>
        <ButtonLink to="/librarian/notify" variant="darkOutline">
          Send Notification
        </ButtonLink>
      </HeroCard>

      {failed && (
        <ErrorBox
          error={failed.error}
          onRetry={() => queries.forEach((q) => q.isError && q.refetch())}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Latest Loans" subtitle="Across all members" viewAllTo="/librarian/loans">
          {recent.isPending ? (
            <div role="status" className="space-y-3">
              <span className="sr-only">Loading loans</span>
              {Array.from({ length: 3 }, (_, i) => (
                <span key={i} className="skeleton block h-12 w-full" />
              ))}
            </div>
          ) : recent.isError ? (
            <p className="text-muted">Could not load loans.</p>
          ) : latest.length === 0 ? (
            <EmptyState title="No loans yet" description="Loans will show up here." />
          ) : (
            <div>
              {latest.map((loan) => (
                <LoanRow key={loan.id} loan={loan} />
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Librarian Tools" subtitle="Jump to a task">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {TOOLS.map(({ to, label, icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex h-full flex-col items-center gap-2 rounded-2xl border border-line p-4 text-center text-sm font-semibold transition hover:border-primary hover:bg-page"
                >
                  <IconTile icon={icon} tone="cream" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  )
}
