import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarClock } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { getErrorMessage } from '../../api/client'
import {
  cancelReservation,
  listMyReservations,
  reservationKeys,
} from '../../api/reservations'
import BookTitle from '../../components/BookTitle'
import Button from '../../components/Button'
import ButtonLink from '../../components/ButtonLink'
import ConfirmDialog from '../../components/ConfirmDialog'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import IconTile from '../../components/IconTile'
import Loading from '../../components/Loading'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import { useBookTitle } from '../../hooks/useBook'
import { formatDate } from '../../utils/format'
import type { Reservation } from '../../types'

function ReservationRow({
  reservation,
  onCancel,
}: {
  reservation: Reservation
  onCancel: () => void
}) {
  const title = useBookTitle(reservation.bookId)
  const cancellable = reservation.status === 'waiting' || reservation.status === 'ready'

  return (
    <li className="flex flex-col gap-3 border-b border-line py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <IconTile icon={CalendarClock} />
        <div className="min-w-0">
          <Link
            to={`/catalog/${reservation.bookId}`}
            className="block truncate font-semibold hover:text-primary"
          >
            {title}
          </Link>
          <p className="text-xs text-muted">
            Reserved {formatDate(reservation.reservedAt)}
            {reservation.expiresAt && ` · Expires ${formatDate(reservation.expiresAt)}`}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <StatusBadge status={reservation.status} />
        {cancellable && (
          <Button
            size="sm"
            variant="danger"
            onClick={onCancel}
            aria-label={`Cancel reservation for ${title}`}
          >
            Cancel
          </Button>
        )}
      </div>
    </li>
  )
}

export default function MyReservationsPage() {
  const { memberId } = useAuth()
  const id = memberId as number
  const toast = useToast()
  const queryClient = useQueryClient()
  const [toCancel, setToCancel] = useState<Reservation | null>(null)

  const reservations = useQuery({
    queryKey: reservationKeys.mine(id),
    queryFn: () => listMyReservations(id),
  })

  const cancel = useMutation({
    mutationFn: cancelReservation,
    onSuccess: () => {
      toast.success('Reservation cancelled.')
      queryClient.invalidateQueries({ queryKey: reservationKeys.all })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setToCancel(null),
  })

  const items = [...(reservations.data ?? [])].sort((a, b) =>
    (b.reservedAt ?? '').localeCompare(a.reservedAt ?? ''),
  )

  if (reservations.isPending) return <Loading rows={4} label="Loading reservations" />
  if (reservations.isError) {
    return <ErrorBox error={reservations.error} onRetry={() => reservations.refetch()} />
  }
  if (items.length === 0) {
    return (
      <EmptyState
        icon={CalendarClock}
        title="No reservations"
        description="When a book has no free copies you can reserve it from its page."
        action={<ButtonLink to="/catalog">Browse catalog</ButtonLink>}
      />
    )
  }

  return (
    <>
      <ul className="rounded-2xl border border-line bg-surface px-6 shadow-sm">
        {items.map((r) => (
          <ReservationRow key={r.id} reservation={r} onCancel={() => setToCancel(r)} />
        ))}
      </ul>

      <ConfirmDialog
        open={toCancel !== null}
        title="Cancel this reservation?"
        message={
          <>
            Your place in the queue for <BookTitle bookId={toCancel?.bookId} /> will be lost.
          </>
        }
        confirmLabel="Cancel reservation"
        cancelLabel="Keep it"
        destructive
        loading={cancel.isPending}
        onConfirm={() => toCancel?.id !== undefined && cancel.mutate(toCancel.id)}
        onCancel={() => setToCancel(null)}
      />
    </>
  )
}
