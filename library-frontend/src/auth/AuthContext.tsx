import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, authStorage, type StoredAuth } from '../api/client'
import type { LoginRequest, LoginResponse, Role } from '../types'

interface AuthContextValue {
  token: string | null
  /** Always taken from here, never typed in by the user. */
  memberId: number | null
  role: Role | null
  isAuthenticated: boolean
  isLibrarian: boolean
  login: (credentials: LoginRequest) => Promise<StoredAuth>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

/** Read the saved login, ignoring anything that looks corrupted. */
function readStoredAuth(): StoredAuth | null {
  const saved = authStorage.get()
  const valid =
    saved &&
    typeof saved.token === 'string' &&
    saved.token.length > 0 &&
    typeof saved.memberId === 'number' &&
    (saved.role === 'member' || saved.role === 'librarian')
  if (!valid) {
    authStorage.clear()
    return null
  }
  return saved
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [auth, setAuth] = useState<StoredAuth | null>(readStoredAuth)

  const login = useCallback(
    async (credentials: LoginRequest) => {
      const { data } = await api.post<LoginResponse>('/auth/login', credentials)
      if (!data.token || typeof data.memberId !== 'number' || !data.role) {
        throw new Error('The server sent an incomplete login response.')
      }
      const next: StoredAuth = {
        token: data.token,
        memberId: data.memberId,
        role: data.role,
      }
      queryClient.clear() // never show the previous user's cached data
      authStorage.set(next)
      setAuth(next)
      return next
    },
    [queryClient],
  )

  const logout = useCallback(() => {
    authStorage.clear()
    queryClient.clear()
    setAuth(null)
  }, [queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({
      token: auth?.token ?? null,
      memberId: auth?.memberId ?? null,
      role: auth?.role ?? null,
      isAuthenticated: auth !== null,
      isLibrarian: auth?.role === 'librarian',
      login,
      logout,
    }),
    [auth, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
