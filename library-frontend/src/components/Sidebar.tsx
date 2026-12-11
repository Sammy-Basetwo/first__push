import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronRight, GraduationCap, LogOut } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import IconTile from './IconTile'
import {
  navFor,
  type NavGroup,
  type NavLink as NavLinkEntry,
} from './navConfig'

interface SidebarProps {
  /** Mobile drawer state. On desktop the sidebar is always visible. */
  open: boolean
  onClose: () => void
  /** Current member, shown in the user card. */
  fullName?: string
  regNo?: string
  userLoading?: boolean
}

/** Links that stay highlighted on their sub-pages (e.g. /catalog/12). */
const PREFIX_MATCH = new Set(['/catalog'])

const initials = (name?: string) =>
  (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?'

const groupHasPath = (group: NavGroup, pathname: string) =>
  group.items.some((item) => item.to === pathname)

function TopLink({ item, onNavigate }: { item: NavLinkEntry; onNavigate: () => void }) {
  return (
    <NavLink
      to={item.to}
      end={!PREFIX_MATCH.has(item.to)}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-2 py-2 font-semibold transition ${
          isActive ? 'bg-brand-gradient text-white' : 'text-fg hover:bg-page'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <IconTile icon={item.icon} tone={isActive ? 'onDark' : 'gray'} />
          <span className="flex-1 truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  )
}

function Group({
  group,
  expanded,
  onToggle,
  onNavigate,
}: {
  group: NavGroup
  expanded: boolean
  onToggle: () => void
  onNavigate: () => void
}) {
  const panelId = `nav-group-${group.label.replace(/\W+/g, '-').toLowerCase()}`
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left font-semibold text-fg transition hover:bg-page"
      >
        <IconTile icon={group.icon} />
        <span className="flex-1 truncate">{group.label}</span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`text-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
        />
      </button>
      {expanded && (
        <ul id={panelId} className="mb-1 ml-12 mt-1 space-y-1">
          {group.items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={!PREFIX_MATCH.has(item.to)}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-gradient text-white'
                      : 'text-muted hover:bg-page hover:text-fg'
                  }`
                }
              >
                <item.icon size={16} aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Sidebar({
  open,
  onClose,
  fullName,
  regNo,
  userLoading = false,
}: SidebarProps) {
  const { role, isAuthenticated, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const entries = navFor(role)

  // Groups containing the current page start (and stay) expanded.
  const activeGroups = () =>
    entries
      .filter((e): e is NavGroup => e.kind === 'group' && groupHasPath(e, pathname))
      .map((g) => g.label)
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(activeGroups()))
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setExpanded((prev) => new Set([...prev, ...activeGroups()]))
  }

  const toggle = (label: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })

  // Escape closes the mobile drawer.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const handleLogout = () => {
    logout()
    onClose()
    navigate('/login', { replace: true })
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink/50 lg:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-line bg-surface transition-transform duration-200 lg:visible lg:translate-x-0 ${
          open ? 'translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-line p-5">
          {/* Placeholder logo slot: swap for <img src="/logo.png" alt="Kisii University logo" /> */}
          <span
            aria-hidden="true"
            className="bg-brand-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
          >
            <GraduationCap size={22} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-bold leading-tight">Library</p>
            <p className="truncate text-xs text-muted">Kisii University</p>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2">
          <ul className="divide-y divide-line">
            {entries.map((entry) => (
              <li key={entry.kind === 'group' ? entry.label : entry.to} className="py-1">
                {entry.kind === 'group' ? (
                  <Group
                    group={entry}
                    expanded={expanded.has(entry.label)}
                    onToggle={() => toggle(entry.label)}
                    onNavigate={onClose}
                  />
                ) : (
                  <TopLink item={entry} onNavigate={onClose} />
                )}
              </li>
            ))}
          </ul>
        </nav>

        {/* User card + logout (logged-in users only) */}
        {isAuthenticated && (
          <div className="space-y-3 border-t border-line p-4">
            <div className="flex items-center gap-3 rounded-xl border border-line p-3">
              <span
                aria-hidden="true"
                className="bg-brand-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
              >
                {userLoading ? '' : initials(fullName)}
              </span>
              <div className="min-w-0 flex-1">
                {userLoading ? (
                  <div className="space-y-1.5" role="status" aria-label="Loading profile">
                    <span className="skeleton block h-4 w-28" />
                    <span className="skeleton block h-3 w-20" />
                  </div>
                ) : (
                  <>
                    <p className="truncate font-semibold">{fullName ?? 'Library member'}</p>
                    {regNo && <p className="truncate text-xs text-muted">{regNo}</p>}
                  </>
                )}
              </div>
              <Link
                to="/account/profile"
                onClick={onClose}
                aria-label="Open my profile"
                className="rounded-lg border border-line p-1.5 text-muted hover:bg-page"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-danger-soft px-4 py-2.5 font-semibold text-danger-fg transition hover:bg-danger-bg"
            >
              <LogOut size={18} aria-hidden="true" />
              Logout
            </button>
          </div>
        )}
      </aside>
    </>
  )
}
