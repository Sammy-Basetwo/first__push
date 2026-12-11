import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '../api/client'
import ChatPanel from './ChatPanel'

const chat = vi.fn()
vi.mock('../api/ai', () => ({
  chatWithLibraryAssistant: (input: unknown) => chat(input),
}))

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ChatPanel open onClose={() => {}} />
    </QueryClientProvider>,
  )
}

describe('ChatPanel', () => {
  beforeEach(() => chat.mockReset())

  it('keeps the conversationId and shows sources', async () => {
    chat
      .mockResolvedValueOnce({ message: 'Hello!', conversationId: 'c-1', sources: ['Loan policy'] })
      .mockResolvedValueOnce({ message: 'Two weeks.', conversationId: 'c-1' })
    setup()

    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'Hi' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(await screen.findByText('Hello!')).toBeInTheDocument()
    expect(screen.getByText('Loan policy')).toBeInTheDocument()
    expect(chat).toHaveBeenLastCalledWith({ message: 'Hi', conversationId: undefined })

    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'How long?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(await screen.findByText('Two weeks.')).toBeInTheDocument()
    expect(chat).toHaveBeenLastCalledWith({ message: 'How long?', conversationId: 'c-1' })
  })

  it('shows a retry on 503 and resends the same message', async () => {
    chat
      .mockRejectedValueOnce(new ApiRequestError(503, 'UNAVAILABLE', 'Service unavailable, try again.'))
      .mockResolvedValueOnce({ message: 'Back online.', conversationId: 'c-2' })
    setup()

    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'Anyone there?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable, try again.')

    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    await waitFor(() => expect(screen.getByText('Back online.')).toBeInTheDocument())
    expect(chat).toHaveBeenCalledTimes(2)
    expect(screen.getAllByText('Anyone there?')).toHaveLength(1)
  })
})
