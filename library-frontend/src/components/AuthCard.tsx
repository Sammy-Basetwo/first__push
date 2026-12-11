import type { ReactNode } from 'react'
import { Library } from 'lucide-react'

interface AuthCardProps {
  title: string
  subtitle: string
  children: ReactNode
  /** Link under the form, e.g. "No account? Register". */
  footer?: ReactNode
  /** Wider card for longer forms. */
  wide?: boolean
}

/** Centered white card with the logo, used by Login and Register. */
export default function AuthCard({ title, subtitle, children, footer, wide }: AuthCardProps) {
  return (
    <div
      className={`mx-auto w-full rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8 ${
        wide ? 'max-w-xl' : 'max-w-md'
      }`}
    >
      <div className="mb-6 flex flex-col items-center text-center">
        {/* Logo slot: replace with <img src="/logo.png" alt="Kisii University" /> */}
        <span
          aria-hidden="true"
          className="bg-brand-gradient flex h-14 w-14 items-center justify-center rounded-2xl text-white"
        >
          <Library size={28} />
        </span>
        <p className="mt-3 text-base font-bold">Library</p>
        <p className="text-xs text-muted">Kisii University</p>
        <h1 className="page-title mt-5">{title}</h1>
        <p className="mt-1 text-muted">{subtitle}</p>
      </div>
      {children}
      {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
    </div>
  )
}
