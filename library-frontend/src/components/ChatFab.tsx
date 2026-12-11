import { MessageCircle } from 'lucide-react'

interface ChatFabProps {
  /** Opens the chat panel (wired in Phase 7). */
  onClick: () => void
}

/** Floating "Chat with Librarian" button, bottom-right. */
export default function ChatFab({ onClick }: ChatFabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Chat with Librarian"
      className="group fixed bottom-6 right-6 z-30 flex items-center gap-3 rounded-full"
    >
      <span className="hidden rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white shadow-sm sm:inline-block">
        Chat with Librarian
      </span>
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-ink text-accent shadow-sm transition group-hover:scale-105">
        <MessageCircle size={26} aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full bg-success-fg ring-2 ring-page"
        />
      </span>
    </button>
  )
}
