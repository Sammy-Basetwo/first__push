import { api } from './client'
import { fetchAllPages } from './paging'
import type {
  EmailNotificationInput,
  Notification,
  Paged,
  SmsNotificationInput,
} from '../types'

export const notificationKeys = {
  all: ['notifications'] as const,
  mine: (memberId: number) => ['notifications', 'mine', memberId] as const,
}

export const listNotifications = async (params: { page?: number; limit?: number } = {}) =>
  (await api.get<Paged<Notification>>('/notifications', { params })).data

/** The spec has no memberId filter, so fetch everything and filter here. */
export const listMyNotifications = async (memberId: number) => {
  const all = await fetchAllPages((page, limit) => listNotifications({ page, limit }))
  return all.filter((n) => n.memberId === memberId)
}

/** Librarians. 202 = queued. 503 = email service down. */
export const sendEmailNotification = async (input: EmailNotificationInput) =>
  (await api.post<Notification>('/notifications/email', input)).data

/** Librarians. 202 = queued. 503 = SMS service down. */
export const sendSmsNotification = async (input: SmsNotificationInput) =>
  (await api.post<Notification>('/notifications/sms', input)).data
