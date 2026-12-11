import { Link, useLocation } from 'react-router-dom'
import { Construction } from 'lucide-react'
import EmptyState from '../components/EmptyState'
import { findPageMeta } from '../components/navConfig'

interface PlaceholderProps {
  /** Overrides the title taken from navConfig (useful for routes not in the sidebar). */
  title?: string
  /** Phase that will build this page, e.g. "Phase 4". */
  phase?: string
}

/** Temporary page for routes that are not built yet. Delete usages as phases land. */
export default function Placeholder({ title, phase }: PlaceholderProps) {
  const { pathname } = useLocation()
  const meta = findPageMeta(pathname)
  const heading = title ?? meta.title

  return (
    <EmptyState
      icon={Construction}
      title={`${heading} is coming soon`}
      description={
        phase
          ? `This screen will be built in ${phase}.`
          : 'This screen has not been built yet.'
      }
      action={
        <Link
          to="/"
          className="bg-brand-gradient inline-block rounded-xl px-4 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Back to home
        </Link>
      }
    />
  )
}
