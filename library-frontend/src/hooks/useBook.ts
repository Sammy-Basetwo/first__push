import { useQuery } from '@tanstack/react-query'
import { bookKeys, getBook } from '../api/books'

/** One book by id. Cached by id, so a list of loans does not refetch the same book. */
export function useBook(bookId?: number) {
  return useQuery({
    queryKey: bookKeys.detail(bookId ?? 0),
    queryFn: () => getBook(bookId as number),
    enabled: bookId !== undefined,
    staleTime: 10 * 60 * 1000,
  })
}

/** Loans and reservations only hold a bookId, so look the title up. */
export function useBookTitle(bookId?: number): string {
  const { data, isPending } = useBook(bookId)
  if (data?.title) return data.title
  if (isPending) return 'Loading…'
  return `Book #${bookId}`
}
