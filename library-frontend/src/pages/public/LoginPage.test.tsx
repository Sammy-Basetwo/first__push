import { fireEvent, screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { authStorage } from '../../api/client'
import { mockApi, renderWithProviders } from '../../test/utils'
import LoginPage from './LoginPage'

function renderLogin() {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/catalog" element={<p>Catalog page</p>} />
    </Routes>,
    '/login',
  )
}

function fillAndSubmit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: email } })
  fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
}

describe('Login', () => {
  it('logs in, saves the session and goes to the catalog', async () => {
    const calls = mockApi((req) =>
      req.method === 'post' && req.url === '/auth/login'
        ? { data: { token: 'abc', memberId: 7, role: 'member' } }
        : undefined,
    )
    renderLogin()

    fillAndSubmit('sam@kisiiuniversity.ac.ke', 'secret123')

    expect(await screen.findByText('Catalog page')).toBeInTheDocument()
    expect(calls[0].body).toEqual({ email: 'sam@kisiiuniversity.ac.ke', password: 'secret123' })
    expect(authStorage.get()).toEqual({ token: 'abc', memberId: 7, role: 'member' })
  })

  it('shows the server message on a wrong password and stays logged out', async () => {
    mockApi(() => ({
      status: 401,
      data: { code: 'UNAUTHORIZED', message: 'Invalid email or password.' },
    }))
    renderLogin()

    fillAndSubmit('sam@kisiiuniversity.ac.ke', 'wrong')

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')
    expect(screen.queryByText('Catalog page')).not.toBeInTheDocument()
    expect(authStorage.get()).toBeNull()
  })

  it('validates empty fields without calling the API', () => {
    const calls = mockApi(() => undefined)
    renderLogin()

    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByText('Enter your email.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(calls).toHaveLength(0)
  })
})
