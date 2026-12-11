import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell, CircleHelp, Menu } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { findPageMeta } from './navConfig'

interface HeaderProps {
  /** Opens the mobile drawer. */
  onMenuClick: () => void
  /** Opens the librarian chat (the help button). */
  onHelpClick: () => void
  /** Shows the small red dot on the bell. */
  hasUnread?: boolean
}

const ICON_BUTTON =
  'relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted transition hover:bg-page hover:text-fg'

export default function Header({ onMenuClick, onHelpClick, hasUnread = false }: HeaderProps) {
  const { isAuthenticated } = useAuth()
  const { pathname } = useLocation()
  const { title, subtitle } = findPageMeta(pathname)

  useEffect(() => {
    document.title = `${title} · Kisii University Library`
  }, [title])

  return (
    <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-line bg-surface px-4 py-4 sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open menu"
        className={`${ICON_BUTTON} lg:hidden`}
      >
        <Menu size={20} aria-hidden="true" />
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="page-title truncate">{title}</h1>
        <p className="truncate text-muted">{subtitle}</p>
      </div>

      {isAuthenticated && (
        <div className="flex items-center gap-2">
          <Link
            to="/notifications"
            aria-label={hasUnread ? 'Notifications (you have unread messages)' : 'Notifications'}
            className={ICON_BUTTON}
          >
            <Bell size={20} aria-hidden="true" />
            {hasUnread && (
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-danger-fg ring-2 ring-surface"
              />
            )}
          </Link>
          <button
            type="button"
            onClick={onHelpClick}
            aria-label="Help: chat with the librarian"
            className={ICON_BUTTON}
          >
            <CircleHelp size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </header>
  )
}
