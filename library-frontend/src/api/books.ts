import { api } from './client'
import type { Book, BookInput, Paged } from '../types'

export interface ListBooksParams {
  q?: string
  categoryId?: number
  page?: number
  limit?: number
  /** Field name, prefix with - for descending (e.g. -title). */
  sort?: string
}

/** Query keys, so mutations can invalidate the right cache entries. */
export const bookKeys = {
  all: ['books'] as const,
  list: (params: ListBooksParams) => ['books', 'list', params] as const,
  detail: (id: number) => ['books', 'detail', id] as const,
}

export const listBooks = async (params: ListBooksParams = {}) =>
  (await api.get<Paged<Book>>('/books', { params })).data

export const getBook = async (bookId: number) =>
  (await api.get<Book>(`/books/${bookId}`)).data

/** Librarians only. 409 = duplicate ISBN. */
export const createBook = async (input: BookInput) =>
  (await api.post<Book>('/books', input)).data

/** Librarians only. Full replace, so send every field. */
export const replaceBook = async (bookId: number, input: BookInput) =>
  (await api.put<Book>(`/books/${bookId}`, input)).data

/** Librarians only. 409 = the book has active loans. */
export const deleteBook = async (bookId: number) => {
  await api.delete(`/books/${bookId}`)
}
