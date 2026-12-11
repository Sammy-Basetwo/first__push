import { useBookTitle } from '../hooks/useBook'

/** Renders a book's title from its id. */
export default function BookTitle({ bookId }: { bookId?: number }) {
  return <>{useBookTitle(bookId)}</>
}
