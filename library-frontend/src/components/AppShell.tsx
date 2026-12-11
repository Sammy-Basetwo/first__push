import { useCallback, useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { UserCircle } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useCurrentMember } from '../hooks/useCurrentMember'
import ChatFab from './ChatFab'
import ChatPanel from './ChatPanel'
import Header from './Header'
import Sidebar from './Sidebar'

/** Layout route: sidebar + header + page content + chat button. */
export default function AppShell() {
  const { isAuthenticated, memberId } = useAuth()
  const member = useCurrentMember()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const fullName = member.data?.fullName
  const regNo = member.data?.regNo

  return (
    <div className="min-h-screen bg-page">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:font-semibold"
      >
        Skip to content
      </a>

      <Sidebar
        open={drawerOpen}
        onClose={closeDrawer}
        fullName={fullName}
        regNo={regNo}
        userLoading={member.isLoading}
      />

      <div className="lg:pl-72">
        <Header
          onMenuClick={() => setDrawerOpen(true)}
          onHelpClick={() => setChatOpen(true)}
        />

        {/* Extra bottom space so the floating chat button never covers the last row. */}
        <main
          id="main"
          className={`mx-auto w-full max-w-6xl p-4 sm:p-6 ${isAuthenticated ? 'pb-28 sm:pb-28' : ''}`}
        >
          {isAuthenticated && (
            <div className="mb-6 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-muted">Welcome back</p>
                {member.isLoading ? (
                  <span className="skeleton mt-1 block h-5 w-40" />
                ) : (
                  <p className="truncate text-base font-bold">
                    {fullName ?? 'Library member'}
                  </p>
                )}
                {regNo && <p className="truncate text-xs text-muted">{regNo}</p>}
              </div>
              <Link
                to="/account/profile"
                aria-label="Open my profile"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-muted transition hover:bg-page hover:text-fg"
              >
                <UserCircle size={20} aria-hidden="true" />
              </Link>
            </div>
          )}

          <Outlet />
        </main>
      </div>

      {isAuthenticated && (
        <>
          <ChatFab onClick={() => setChatOpen(true)} />
          {/* key resets the conversation when a different member logs in */}
          <ChatPanel key={memberId} open={chatOpen} onClose={() => setChatOpen(false)} />
        </>
      )}
    </div>
  )
}
