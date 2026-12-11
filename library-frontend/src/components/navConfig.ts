import {
  ArrowLeftRight,
  Bell,
  BookCheck,
  BookMarked,
  BookOpen,
  BookPlus,
  CalendarClock,
  Calculator,
  History,
  House,
  Library,
  LogIn,
  PenLine,
  Receipt,
  Send,
  ShieldCheck,
  Sparkles,
  Tags,
  ThumbsUp,
  TrendingUp,
  User,
  UserCircle,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '../types'

/** One route shown in the sidebar. title/subtitle feed the page header. */
export interface NavLink {
  kind: 'link'
  to: string
  label: string
  icon: LucideIcon
  title: string
  subtitle: string
  /** Only these roles see the item. Omit for everyone logged in. */
  roles?: Role[]
}

/** A collapsible group of links. */
export interface NavGroup {
  kind: 'group'
  label: string
  icon: LucideIcon
  items: NavLink[]
  roles?: Role[]
}

export type NavEntry = NavLink | NavGroup

const link = (
  to: string,
  label: string,
  icon: LucideIcon,
  subtitle: string,
  title = label,
): NavLink => ({ kind: 'link', to, label, icon, title, subtitle })

/** Single source of truth for sidebar items and routes. */
const ALL_NAV: NavEntry[] = [
  link('/', 'Home', House, 'Your library at a glance'),
  {
    kind: 'group',
    label: 'Library',
    icon: Library,
    items: [
      link('/catalog', 'Browse Catalog', BookOpen, 'Search and borrow books'),
      link('/ai-search', 'AI Search', Sparkles, 'Describe what you want to read'),
    ],
  },
  {
    kind: 'group',
    label: 'My Library',
    icon: BookMarked,
    roles: ['member'],
    items: [
      link('/my/loans', 'My Loans', BookCheck, 'Books you have borrowed'),
      link('/my/reservations', 'My Reservations', CalendarClock, 'Books waiting for you'),
      link('/my/recommendations', 'Recommendations', ThumbsUp, 'Picked for you'),
    ],
  },
  {
    kind: 'group',
    label: 'Fines & Payments',
    icon: Wallet,
    items: [
      link('/fines', 'My Fines', Receipt, 'Fines on your account'),
      link('/fines/history', 'Payment History', History, 'Fines you have settled'),
    ],
  },
  link('/notifications', 'Notifications', Bell, 'Messages from the library'),
  {
    kind: 'group',
    label: 'My Account',
    icon: User,
    items: [link('/account/profile', 'Profile', UserCircle, 'Your details')],
  },
  {
    kind: 'group',
    label: 'Librarian',
    icon: ShieldCheck,
    roles: ['librarian'],
    items: [
      link('/librarian/books', 'Manage Books', BookPlus, 'Add, edit and remove books'),
      link('/librarian/members', 'Members', Users, 'Manage library members'),
      link('/librarian/loans', 'All Loans', ArrowLeftRight, 'Borrow, return and renew for members'),
      link('/librarian/fines-calculator', 'Fines Calculator', Calculator, 'Work out a fine for a loan'),
      link('/librarian/categories', 'Categories', Tags, 'Book categories'),
      link('/librarian/authors', 'Authors', PenLine, 'Author records'),
      link('/librarian/notify', 'Send Notification', Send, 'Email or SMS a member'),
      link('/librarian/forecast', 'Demand Forecast', TrendingUp, 'Advisory only'),
    ],
  },
]

const GUEST_NAV: NavEntry[] = [
  link('/login', 'Login', LogIn, 'Sign in to your library account'),
  link('/register', 'Register', UserPlus, 'Create a library account'),
]

/** Sidebar entries for a role (null = guest). */
export function navFor(role: Role | null): NavEntry[] {
  if (!role) return GUEST_NAV
  const allowed = (roles?: Role[]) => !roles || roles.includes(role)
  return ALL_NAV.filter((entry) => allowed(entry.roles))
}

/** Pages that are not in the sidebar but still need a header title. */
const EXTRA_PAGES: Array<{ prefix: string; title: string; subtitle: string }> = [
  { prefix: '/catalog/', title: 'Book details', subtitle: 'Availability and borrowing' },
]

const DEFAULT_META = { title: 'Library', subtitle: 'Kisii University' }

/** Header title and subtitle for the current URL. */
export function findPageMeta(pathname: string): { title: string; subtitle: string } {
  const links = [...ALL_NAV, ...GUEST_NAV].flatMap((e) =>
    e.kind === 'group' ? e.items : [e],
  )
  const exact = links.find((l) => l.to === pathname)
  if (exact) return exact
  const extra = EXTRA_PAGES.find((p) => pathname.startsWith(p.prefix))
  if (extra) return extra
  return DEFAULT_META
}
