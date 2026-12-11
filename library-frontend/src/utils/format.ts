/** "3 Nov 2026", or an em dash when there is no date. */
export function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** 1500 -> "1,500". */
export function formatKes(amount?: number | null): string {
  return Number(amount ?? 0).toLocaleString('en-KE')
}
