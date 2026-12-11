import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { AlertCircle } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { getErrorMessage } from '../../api/client'
import AuthCard from '../../components/AuthCard'
import Button from '../../components/Button'
import TextField from '../../components/TextField'

interface LocationState {
  from?: { pathname: string }
  /** Set by the Register page so the email is already filled in. */
  registeredEmail?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const state = (useLocation().state ?? {}) as LocationState

  const [email, setEmail] = useState(state.registeredEmail ?? '')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  const mutation = useMutation({ mutationFn: login })

  // Already logged in (or just logged in): go back where we came from, else the catalog.
  if (isAuthenticated) return <Navigate to={state.from?.pathname ?? '/catalog'} replace />

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!email.trim()) next.email = 'Enter your email.'
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid email address.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    mutation.mutate({ email: email.trim(), password })
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to your library account"
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {state.registeredEmail && !mutation.isError && (
        <p
          role="status"
          className="mb-4 rounded-xl bg-success-bg px-3 py-2 text-sm text-success-fg"
        >
          Account created. Log in to continue.
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {mutation.isError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{getErrorMessage(mutation.error)}</span>
          </div>
        )}

        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        <Button type="submit" loading={mutation.isPending} className="w-full">
          Log in
        </Button>
      </form>
    </AuthCard>
  )
}
