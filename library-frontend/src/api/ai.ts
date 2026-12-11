import { api } from './client'
import type {
  Book,
  CategorizeRequest,
  CategorizeResponse,
  ChatRequest,
  ChatResponse,
  DemandForecast,
} from '../types'

export const aiKeys = {
  search: (q: string) => ['ai', 'search', q] as const,
  recommendations: (memberId: number) => ['ai', 'recommendations', memberId] as const,
  forecast: (categoryId: number | undefined, horizonDays: number) =>
    ['ai', 'forecast', categoryId ?? 'all', horizonDays] as const,
}

/** Librarians. 503 = AI service down. A suggestion is only applied when the user picks it. */
export const suggestBookCategories = async (input: CategorizeRequest) =>
  (await api.post<CategorizeResponse>('/ai/categorize', input)).data

/** Natural-language search. The spec returns a plain array (no paging). */
export const aiSearchBooks = async (q: string) =>
  (await api.get<Book[]>('/ai/search', { params: { q } })).data

/** Plain array. memberId must come from the auth context. */
export const getBookRecommendations = async (memberId: number) =>
  (await api.get<Book[]>(`/ai/recommendations/${memberId}`)).data

export interface ForecastParams {
  categoryId?: number
  /** 1-365, the server default is 30. */
  horizonDays?: number
}

/** Librarians. Advisory only. Plain array. */
export const forecastBookDemand = async (params: ForecastParams = {}) =>
  (await api.get<DemandForecast[]>('/ai/forecast/demand', { params })).data

/** Send conversationId from the first reply with every later message. */
export const chatWithLibraryAssistant = async (input: ChatRequest) =>
  (await api.post<ChatResponse>('/ai/chat', input)).data
