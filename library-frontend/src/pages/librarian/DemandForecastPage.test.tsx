import { render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import DemandForecastPage from './DemandForecastPage'

vi.mock('../../api/ai', () => ({
  aiKeys: { forecast: (c: unknown, h: unknown) => ['ai', 'forecast', c, h] },
  forecastBookDemand: async () => [
    { bookId: 1, forecastPeriod: '2026-12-31', estimatedLoans: 3, confidence: 0.5 },
    { bookId: 2, forecastPeriod: '2026-12-31', estimatedLoans: 12.34, confidence: 0.9 },
  ],
}))
vi.mock('../../api/categories', () => ({
  categoryKeys: { all: ['categories'] },
  listCategories: async () => [],
}))
vi.mock('../../components/BookTitle', () => ({
  default: ({ bookId }: { bookId?: number }) => <>Book {bookId}</>,
}))

describe('DemandForecastPage', () => {
  it('is labelled advisory and sorts by estimated loans, highest first', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <DemandForecastPage />
      </QueryClientProvider>,
    )
    expect(screen.getByText('Advisory only')).toBeInTheDocument()

    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows[0]).toHaveTextContent('Book 2')
    expect(rows[0]).toHaveTextContent('12.3')
    expect(rows[0]).toHaveTextContent('90%')
    expect(rows[1]).toHaveTextContent('Book 1')
  })
})
