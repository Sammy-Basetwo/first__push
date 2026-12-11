import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'

interface Props {
  children: ReactNode
  /** When this value changes (e.g. the URL), the boundary tries to render again. */
  resetKey?: string
}

interface State {
  failed: boolean
}

/** Catches render crashes so the user sees a message instead of a blank screen. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unexpected UI error:', error, info.componentStack)
  }

  componentDidUpdate(prev: Props) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) {
      this.setState({ failed: false })
    }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div
        role="alert"
        className="mx-auto mt-16 max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-sm"
      >
        <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-danger-bg text-danger-fg">
          <AlertTriangle size={20} aria-hidden="true" />
        </span>
        <h1 className="card-title mt-4">Something went wrong</h1>
        <p className="mt-1 text-muted">
          The page hit an unexpected problem. Reload to try again.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-brand-gradient rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110"
          >
            Reload page
          </button>
          {/* Plain link on purpose: the router itself may be what crashed. */}
          <a
            href="/"
            className="rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold hover:bg-tile-gray"
          >
            Back to home
          </a>
        </div>
      </div>
    )
  }
}

/** Boundary that recovers when the user navigates to another page. Must sit inside the router. */
export default function RouteErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>
}
