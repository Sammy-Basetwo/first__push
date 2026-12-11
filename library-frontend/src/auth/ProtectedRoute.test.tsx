import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { loginAs, renderWithProviders } from '../test/utils'
import ProtectedRoute from './ProtectedRoute'

function renderAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<p>Login screen</p>} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<p>Member home</p>} />
      </Route>
      <Route element={<ProtectedRoute requireRole="librarian" />}>
        <Route path="/librarian/books" element={<p>Manage books</p>} />
      </Route>
    </Routes>,
    route,
  )
}

describe('Librarian-only route', () => {
  it('blocks a member', () => {
    loginAs({ role: 'member' })
    renderAt('/librarian/books')

    expect(screen.getByRole('alert')).toHaveTextContent('Access denied')
    expect(screen.queryByText('Manage books')).not.toBeInTheDocument()
  })

  it('lets a librarian in', () => {
    loginAs({ role: 'librarian' })
    renderAt('/librarian/books')

    expect(screen.getByText('Manage books')).toBeInTheDocument()
  })

  it('sends a guest to the login page', () => {
    renderAt('/librarian/books')

    expect(screen.getByText('Login screen')).toBeInTheDocument()
    expect(screen.queryByText('Manage books')).not.toBeInTheDocument()
  })

  it('also protects ordinary pages from guests', () => {
    renderAt('/')

    expect(screen.getByText('Login screen')).toBeInTheDocument()
  })
})
