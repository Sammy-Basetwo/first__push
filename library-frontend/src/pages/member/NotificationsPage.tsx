import { useQuery } from '@tanstack/react-query'
import { Bell, Mail, MessageSquare } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { listMyNotifications, notificationKeys } from '../../api/notifications'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import IconTile from '../../components/IconTile'
import Loading from '../../components/Loading'
import StatusBadge from '../../components/StatusBadge'
import { formatDate } from '../../utils/format'

export default function NotificationsPage() {
  const { memberId } = useAuth()
  const id = memberId as number

  const notifications = useQuery({
    queryKey: notificationKeys.mine(id),
    queryFn: () => listMyNotifications(id),
  })

  if (notifications.isPending) return <Loading rows={4} label="Loading notifications" />
  if (notifications.isError) {
    return <ErrorBox error={notifications.error} onRetry={() => notifications.refetch()} />
  }

  const items = [...(notifications.data ?? [])].sort(
    (a, b) => (b.sentAt ?? '').localeCompare(a.sentAt ?? '') || (b.id ?? 0) - (a.id ?? 0),
  )

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="No notifications"
        description="Messages from the library, like due-date reminders, will appear here."
      />
    )
  }

  return (
    <ul className="rounded-2xl border border-line bg-surface px-6 shadow-sm">
      {items.map((n) => (
        <li key={n.id} className="flex items-start gap-3 border-b border-line py-4 last:border-b-0">
          <IconTile icon={n.channel === 'sms' ? MessageSquare : Mail} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">
                {n.subject || (n.channel === 'sms' ? 'SMS message' : 'Message from the library')}
              </p>
              <span className="text-xs text-muted">{formatDate(n.sentAt)}</span>
            </div>
            <p className="mt-1 whitespace-pre-line text-sm text-muted">{n.message}</p>
            {n.status && n.status !== 'sent' && (
              <div className="mt-2">
                <StatusBadge status={n.status} />
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
