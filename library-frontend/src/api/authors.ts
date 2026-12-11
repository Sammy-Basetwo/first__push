import { api } from './client'
import type { Author, AuthorInput, Paged } from '../types'

export const authorKeys = {
  all: ['authors'] as const,
  list: (page: number, limit: number) => ['authors', 'list', page, limit] as const,
}

/** Public (no token). */
export const listAuthors = async (params: { page?: number; limit?: number } = {}) =>
  (await api.get<Paged<Author>>('/authors', { params })).data

export const createAuthor = async (input: AuthorInput) =>
  (await api.post<Author>('/authors', input)).data
