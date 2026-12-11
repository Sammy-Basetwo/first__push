import type { ReactNode } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from './AuthContext'
import type { Role } from '../types'

interface ProtectedRouteProps {
  /** Only this role may open the route. Omit to allow any logged-in user. */
  requireRole?: Role
  /** Wrap a page directly, or leave empty to use as a layout route (<Outlet />). */
  children?: ReactNode
}

export default function ProtectedRoute({ requireRole, children }: ProtectedRouteProps) {
  const { isAuthenticated, role } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (requireRole && role !== requireRole) {
    return (
      <div
        role="alert"
        className="mx-auto mt-10 max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-sm"
      >
        <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-danger-bg text-danger-fg">
          <ShieldAlert size={20} aria-hidden="true" />
        </div>
        <h1 className="card-title">Access denied</h1>
        <p className="mt-1 text-muted">
          You do not have permission to open this page.
        </p>
        <Link
          to="/"
          className="bg-brand-gradient mt-5 inline-block rounded-xl px-4 py-2 font-semibold text-white"
        >
          Back to home
        </Link>
      </div>
    )
  }

  return <>{children ?? <Outlet />}</>
}
