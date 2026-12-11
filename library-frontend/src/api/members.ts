import { api } from './client'
import type { Member, MemberInput, MemberPatch, Paged } from '../types'

export interface ListParams {
  page?: number
  limit?: number
}

/** Query keys, so pages can invalidate the right cache entries. */
export const memberKeys = {
  all: ['members'] as const,
  list: (params: ListParams) => ['members', 'list', params] as const,
  detail: (id: number) => ['members', 'detail', id] as const,
}

/** Librarians only. */
export const listMembers = async (params: ListParams = {}) =>
  (await api.get<Paged<Member>>('/members', { params })).data

/** Public (no token). */
export const registerMember = async (input: MemberInput) =>
  (await api.post<Member>('/members', input)).data

export const getMember = async (memberId: number) =>
  (await api.get<Member>(`/members/${memberId}`)).data

export const updateMember = async (memberId: number, patch: MemberPatch) =>
  (await api.patch<Member>(`/members/${memberId}`, patch)).data

/** Librarians only. */
export const deactivateMember = async (memberId: number) =>
  (await api.post<Member>(`/members/${memberId}/deactivate`)).data
