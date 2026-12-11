import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { api, authStorage, type StoredAuth } from '../api/client'
import { AuthProvider } from '../auth/AuthContext'
import { ToastProvider } from '../components/Toast'

export interface MockRequest {
  method: string
  /** Path as the app wrote it, without the base URL, e.g. "/books". */
  url: string
  params?: Record<string, unknown>
  /** Parsed JSON body, if any. */
  body?: Record<string, unknown>
}

export interface MockReply {
  status?: number
  data?: unknown
}

export type Handler = (req: MockRequest) => MockReply | undefined

/**
 * Replaces the network layer of the real axios client. Interceptors still run, so
 * error mapping (409 -> readable message, 401 -> login) is tested for real.
 * Returns the list of requests that were made.
 */
export function mockApi(handler: Handler): MockRequest[] {
  const calls: MockRequest[] = []
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const req: MockRequest = {
      method: (config.method ?? 'get').toLowerCase(),
      url: config.url ?? '',
      params: config.params,
      body: typeof config.data === 'string' ? JSON.parse(config.data) : undefined,
    }
    calls.push(req)
    const reply = handler(req) ?? { status: 404, data: { code: 'NOT_FOUND', message: 'Not found' } }
    const status = reply.status ?? 200
    const response = { data: reply.data, status, statusText: '', headers: {}, config }
    if (status >= 400) {
      throw new AxiosError(`Request failed with status ${status}`, 'ERR_BAD_REQUEST', config, null, response)
    }
    return response
  }
  return calls
}

/** Pretends someone is logged in. Call before render(). */
export function loginAs(auth: Partial<StoredAuth> = {}) {
  authStorage.set({ token: 'test-token', memberId: 7, role: 'member', ...auth })
}

export function renderWithProviders(ui: ReactElement, route = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>
          <ToastProvider>{ui}</ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
