import { fireEvent, screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { mockApi, renderWithProviders, loginAs, type Handler } from '../../test/utils'
import CatalogPage from './CatalogPage'

const book = (id: number, title: string) => ({
  id,
  title,
  isbn: `97800000000${id}`,
  availableCopies: 2,
  totalCopies: 3,
})

const catalogHandler: Handler = (req) => {
  if (req.url === '/categories') return { data: [{ id: 1, name: 'Computing' }] }
  if (req.url === '/books') {
    const q = String(req.params?.q ?? '')
    const rows = q
      ? [book(3, 'Learning Python')]
      : [book(1, 'Intro to Algorithms'), book(2, 'Operating Systems')]
    return { data: { data: rows, meta: { total: rows.length, page: 1, limit: 12 } } }
  }
  return undefined
}

function renderCatalog() {
  loginAs()
  return renderWithProviders(
    <Routes>
      <Route path="/catalog" element={<CatalogPage />} />
    </Routes>,
    '/catalog',
  )
}

describe('Catalog', () => {
  it('searches (debounced) and renders the matching books', async () => {
    const calls = mockApi(catalogHandler)
    renderCatalog()

    expect(await screen.findByText('Intro to Algorithms')).toBeInTheDocument()
    expect(screen.getByText('Operating Systems')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/search books/i), { target: { value: 'python' } })

    expect(await screen.findByText('Learning Python', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByText('Intro to Algorithms')).not.toBeInTheDocument()
    expect(calls.some((c) => c.url === '/books' && c.params?.q === 'python')).toBe(true)
    // Debounce: typing one word must not fire a request per keystroke.
    expect(calls.filter((c) => c.url === '/books' && c.params?.q).length).toBe(1)
  })

  describe('four states', () => {
    it('loading, then success', async () => {
      mockApi(catalogHandler)
      renderCatalog()
      expect(screen.getByText('Loading books')).toBeInTheDocument()
      expect(await screen.findByText('Intro to Algorithms')).toBeInTheDocument()
    })

    it('empty', async () => {
      mockApi((req) =>
        req.url === '/books'
          ? { data: { data: [], meta: { total: 0 } } }
          : catalogHandler(req),
      )
      renderCatalog()
      expect(await screen.findByText('No books found')).toBeInTheDocument()
    })

    it('error with a working retry', async () => {
      let down = true
      mockApi((req) =>
        req.url === '/books' && down
          ? { status: 503, data: { code: 'UNAVAILABLE', message: 'down' } }
          : catalogHandler(req),
      )
      renderCatalog()

      expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable')
      down = false
      fireEvent.click(screen.getByRole('button', { name: /try again/i }))
      expect(await screen.findByText('Intro to Algorithms')).toBeInTheDocument()
    })
  })
})
