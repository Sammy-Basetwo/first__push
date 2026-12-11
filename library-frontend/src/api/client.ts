import axios, { type AxiosError } from 'axios'
import type { ApiError, Role } from '../types'

/* ---------- Auth storage (shared with AuthContext) ---------- */
const STORAGE_KEY = 'library.auth'

export interface StoredAuth {
  token: string
  memberId: number
  role: Role
}

export const authStorage = {
  get(): StoredAuth | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? (JSON.parse(raw) as StoredAuth) : null
    } catch {
      return null
    }
  },
  set(auth: StoredAuth): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(auth))
    } catch {
      /* storage unavailable: session lasts until reload */
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  },
}

/* ---------- Readable errors ---------- */
export class ApiRequestError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
  }
}

export const getErrorMessage = (err: unknown): string =>
  err instanceof Error ? err.message : 'Something went wrong. Please try again.'

export const getErrorStatus = (err: unknown): number | undefined =>
  err instanceof ApiRequestError ? err.status : undefined

export const isServiceUnavailable = (err: unknown): boolean =>
  getErrorStatus(err) === 503

function toApiRequestError(error: AxiosError<Partial<ApiError>>): ApiRequestError {
  if (!error.response) {
    return new ApiRequestError(
      0,
      'NETWORK_ERROR',
      'Cannot reach the server. Check your connection and try again.',
    )
  }

  const status = error.response.status
  const code = error.response.data?.code ?? 'UNKNOWN'
  const server = error.response.data?.message
  const isLogin = (error.config?.url ?? '').startsWith('/auth/login')

  let message: string
  switch (status) {
    case 400:
      message = server ?? 'Some of the information you entered is not valid.'
      break
    case 401:
      message = isLogin
        ? (server ?? 'Invalid email or password.')
        : 'Your session has expired. Please log in again.'
      break
    case 403:
      message = 'You do not have permission to do this.'
      break
    case 404:
      message = server ?? 'We could not find what you were looking for.'
      break
    case 409:
      message =
        server ?? 'This action conflicts with the current state. Refresh and try again.'
      break
    case 503:
      message = 'Service unavailable, try again.'
      break
    default:
      message = server ?? 'Something went wrong. Please try again.'
  }
  return new ApiRequestError(status, code, message)
}

/* ---------- Axios instance ---------- */
const PUBLIC_ENDPOINTS: Array<[method: string, path: string]> = [
  ['get', '/health'],
  ['post', '/auth/login'],
  ['post', '/members'],
  ['get', '/categories'],
  ['get', '/authors'],
  ['get', '/external/students/verify'],
]

const isPublic = (method = 'get', url = ''): boolean => {
  const path = url.split('?')[0]
  return PUBLIC_ENDPOINTS.some(([m, p]) => m === method.toLowerCase() && p === path)
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  if (!isPublic(config.method, config.url)) {
    const auth = authStorage.get()
    if (auth?.token) config.headers.Authorization = `Bearer ${auth.token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<Partial<ApiError>>) => {
    const isLogin = (error.config?.url ?? '').startsWith('/auth/login')
    if (error.response?.status === 401 && !isLogin) {
      authStorage.clear()
      if (window.location.pathname !== '/login') window.location.assign('/login')
    }
    return Promise.reject(toApiRequestError(error))
  },
)
