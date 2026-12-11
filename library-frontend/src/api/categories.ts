import { api } from './client'
import type { Category, CategoryInput } from '../types'

export const categoryKeys = {
  all: ['categories'] as const,
}

/** Public (no token). The spec returns a plain array. */
export const listCategories = async () =>
  (await api.get<Category[]>('/categories')).data

/** Librarians. 409 = a category with this name already exists. */
export const createCategory = async (input: CategoryInput) =>
  (await api.post<Category>('/categories', input)).data
