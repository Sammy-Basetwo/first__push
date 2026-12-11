import { fireEvent, screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { loginAs, mockApi, renderWithProviders } from '../../test/utils'
import BookDetailPage from './BookDetailPage'

const BOOK = {
  id: 5,
  title: 'Clean Code',
  isbn: '9780132350884',
  availableCopies: 2,
  totalCopies: 3,
  authorIds: [],
}

function renderDetail() {
  return renderWithProviders(
    <Routes>
      <Route path="/catalog/:bookId" element={<BookDetailPage />} />
    </Routes>,
    '/catalog/5',
  )
}

describe('Borrow', () => {
  it('shows the conflict message on 409 and sends the memberId from the login', async () => {
    loginAs({ memberId: 7 })
    const calls = mockApi((req) => {
      if (req.method === 'get' && req.url === '/books/5') return { data: BOOK }
      if (req.url === '/authors') return { data: { data: [], meta: { total: 0 } } }
      if (req.url === '/categories') return { data: [] }
      if (req.method === 'post' && req.url === '/loans') {
        return {
          status: 409,
          data: { code: 'CONFLICT', message: 'You have already borrowed this book.' },
        }
      }
      return undefined
    })
    renderDetail()

    fireEvent.click(await screen.findByRole('button', { name: 'Borrow this book' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You have already borrowed this book.',
    )
    const post = calls.find((c) => c.method === 'post' && c.url === '/loans')
    expect(post?.body).toEqual({ bookId: 5, memberId: 7 })
    // The button comes back so the user can try again later.
    expect(screen.getByRole('button', { name: 'Borrow this book' })).toBeEnabled()
  })

  it('offers Reserve instead of Borrow when no copies are free', async () => {
    loginAs()
    mockApi((req) =>
      req.url === '/books/5'
        ? { data: { ...BOOK, availableCopies: 0 } }
        : req.url === '/authors'
          ? { data: { data: [], meta: { total: 0 } } }
          : req.url === '/categories'
            ? { data: [] }
            : undefined,
    )
    renderDetail()

    expect(await screen.findByRole('button', { name: 'Reserve this book' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Borrow this book' })).not.toBeInTheDocument()
  })
})
