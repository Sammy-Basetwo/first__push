import { api } from './client'
import { fetchAllPages } from './paging'
import type { Fine, FineCalculation, FineStatus, Paged } from '../types'

export interface ListFinesParams {
  status?: FineStatus
  page?: number
  limit?: number
}

export const fineKeys = {
  all: ['fines'] as const,
  mine: (memberId: number, status?: FineStatus) => ['fines', 'mine', memberId, status] as const,
  detail: (id: number) => ['fines', 'detail', id] as const,
}

export const listFines = async (params: ListFinesParams = {}) =>
  (await api.get<Paged<Fine>>('/fines', { params })).data

/** The spec has no memberId filter, so fetch everything and filter here. */
export const listMyFines = async (memberId: number, status?: FineStatus) => {
  const all = await fetchAllPages((page, limit) => listFines({ status, page, limit }))
  return all.filter((f) => f.memberId === memberId)
}

export const getFine = async (fineId: number) =>
  (await api.get<Fine>(`/fines/${fineId}`)).data

/** Returns days overdue and the amount (0 if the loan is not overdue). */
export const calculateFine = async (loanId: number) =>
  (await api.post<FineCalculation>('/fines/calculate', { loanId })).data
