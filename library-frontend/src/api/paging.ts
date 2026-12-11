import type { Paged } from '../types'

/**
 * Fetches every page of a list (100 per page, at most `maxPages`).
 * Needed where the spec has no memberId filter, so the frontend must filter itself.
 */
export async function fetchAllPages<T>(
  fetchPage: (page: number, limit: number) => Promise<Paged<T>>,
  maxPages = 10,
): Promise<T[]> {
  const limit = 100
  const all: T[] = []
  for (let page = 1; page <= maxPages; page++) {
    const res = await fetchPage(page, limit)
    const rows = res.data ?? []
    all.push(...rows)
    const total = res.meta?.total ?? rows.length
    if (rows.length < limit || all.length >= total) break
  }
  return all
}
