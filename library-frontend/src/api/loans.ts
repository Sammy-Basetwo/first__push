import { api } from './client'
import type { Loan, LoanInput, LoanStatus, Paged } from '../types'

export interface ListLoansParams {
  memberId?: number
  status?: LoanStatus
  page?: number
  limit?: number
}

export const loanKeys = {
  all: ['loans'] as const,
  list: (params: ListLoansParams) => ['loans', 'list', params] as const,
}

export const listLoans = async (params: ListLoansParams = {}) =>
  (await api.get<Paged<Loan>>('/loans', { params })).data

/** memberId comes from the auth context, never from a form. */
export const borrowBook = async (input: LoanInput) =>
  (await api.post<Loan>('/loans', input)).data

export const returnLoan = async (loanId: number) =>
  (await api.post<Loan>(`/loans/${loanId}/return`)).data

/** 409 = renewal limit reached, or the book is reserved by someone else. */
export const renewLoan = async (loanId: number) =>
  (await api.post<Loan>(`/loans/${loanId}/renew`)).data
