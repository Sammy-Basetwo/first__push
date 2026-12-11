import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AlertTriangle, RefreshCw, Send, X } from 'lucide-react'
import { chatWithLibraryAssistant } from '../api/ai'
import { getErrorMessage } from '../api/client'
import Button from './Button'

const MAX_LENGTH = 4000 // ChatRequest.message maxLength in the spec

interface ChatMessage {
  id: number
  role: 'user' | 'assistant'
  text: string
  sources?: string[]
}

interface ChatPanelProps {
  open: boolean
  onClose: () => void
}

/**
 * Chat with the library assistant (POST /ai/chat).
 * The conversationId from the first reply is sent with every later message.
 * Stays mounted while closed so the conversation is kept until logout.
 */
export default function ChatPanel({ open, onClose }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [conversationId, setConversationId] = useState<string | undefined>()
  const [draft, setDraft] = useState('')
  /** The last message that failed, kept so "Try again" can resend it. */
  const [failed, setFailed] = useState<{ text: string; error: unknown } | null>(null)
  const nextId = useRef(1)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const send = useMutation({
    mutationFn: (text: string) =>
      chatWithLibraryAssistant({ message: text, conversationId }),
    onSuccess: (reply) => {
      setFailed(null)
      if (reply.conversationId) setConversationId(reply.conversationId)
      setMessages((items) => [
        ...items,
        {
          id: nextId.current++,
          role: 'assistant',
          text: reply.message,
          sources: reply.sources?.filter(Boolean),
        },
      ])
    },
    onError: (error, text) => setFailed({ text, error }),
  })

  const submit = (text: string, addToThread: boolean) => {
    const clean = text.trim()
    if (!clean || clean.length > MAX_LENGTH || send.isPending) return
    if (addToThread) {
      setMessages((items) => [...items, { id: nextId.current++, role: 'user', text: clean }])
    }
    setFailed(null)
    send.mutate(clean)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    submit(draft, true)
    setDraft('')
  }

  // Enter sends, Shift+Enter adds a new line.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit(draft, true)
      setDraft('')
    }
  }

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ block: 'end' })
  }, [messages, send.isPending, failed, open])

  const tooLong = draft.length > MAX_LENGTH
  const unavailable = failed ? getErrorMessage(failed.error) : ''

  return (
    <div
      role="dialog"
      aria-label="Chat with Librarian"
      hidden={!open}
      className="fixed bottom-24 right-4 z-30 flex h-[32rem] max-h-[calc(100vh-8rem)] w-96 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm sm:right-6"
    >
      <header className="flex items-start justify-between gap-3 bg-ink px-4 py-3 text-white">
        <div>
          <h2 className="card-title">Chat with Librarian</h2>
          <p className="text-xs text-subtle">AI assistant. Answers are advisory.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="rounded-lg p-1 text-subtle hover:bg-white/10 hover:text-white focus-visible:outline-white"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <div
        className="flex-1 space-y-3 overflow-y-auto bg-page p-4"
        role="log"
        aria-live="polite"
        aria-label="Conversation"
      >
        {messages.length === 0 && !send.isPending && (
          <p className="text-muted">
            Ask about opening hours, borrowing rules, fines or finding a book.
          </p>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <p
              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm ${
                m.role === 'user'
                  ? 'bg-brand-gradient text-white'
                  : 'border border-line bg-surface text-fg'
              }`}
            >
              {m.text}
            </p>
            {m.sources && m.sources.length > 0 && (
              <div className="mt-1.5 max-w-[85%]">
                <p className="label-caps text-muted">Sources</p>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {m.sources.map((source, i) => (
                    <li
                      key={`${source}-${i}`}
                      className="break-all rounded-full bg-tile-cream px-2.5 py-0.5 text-xs text-fg"
                    >
                      {source}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}

        {send.isPending && (
          <div role="status" className="flex items-start">
            <span className="sr-only">The assistant is typing</span>
            <span className="skeleton block h-9 w-28 rounded-2xl" />
          </div>
        )}

        {failed && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-bg p-3 text-sm text-danger-fg"
          >
            <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p>{unavailable}</p>
              <Button
                size="sm"
                variant="ghost"
                className="mt-2"
                onClick={() => submit(failed.text, false)}
              >
                <RefreshCw size={14} aria-hidden="true" />
                Try again
              </Button>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={onSubmit} className="border-t border-line bg-surface p-3">
        <label htmlFor="chat-input" className="sr-only">
          Your message
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Type your question"
            aria-invalid={tooLong || undefined}
            aria-describedby="chat-count"
            className="w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-sm placeholder:text-muted"
          />
          <Button
            type="submit"
            aria-label="Send message"
            disabled={!draft.trim() || tooLong || send.isPending}
            className="h-10 w-10 shrink-0 p-0!"
          >
            <Send size={16} aria-hidden="true" />
          </Button>
        </div>
        <p
          id="chat-count"
          className={`mt-1 text-right text-xs ${tooLong ? 'text-danger-fg' : 'text-muted'}`}
        >
          {draft.length}/{MAX_LENGTH}
        </p>
      </form>
    </div>
  )
}
