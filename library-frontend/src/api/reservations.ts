import { api } from './client'
import { fetchAllPages } from './paging'
import type { Paged, Reservation, ReservationInput } from '../types'

export const reservationKeys = {
  all: ['reservations'] as const,
  mine: (memberId: number) => ['reservations', 'mine', memberId] as const,
}

export const listReservations = async (params: { page?: number; limit?: number } = {}) =>
  (await api.get<Paged<Reservation>>('/reservations', { params })).data

/** The spec has no memberId filter, so fetch everything and filter here. */
export const listMyReservations = async (memberId: number) => {
  const all = await fetchAllPages((page, limit) => listReservations({ page, limit }))
  return all.filter((r) => r.memberId === memberId)
}

export const createReservation = async (input: ReservationInput) =>
  (await api.post<Reservation>('/reservations', input)).data

export const cancelReservation = async (reservationId: number) => {
  await api.delete(`/reservations/${reservationId}`)
}
