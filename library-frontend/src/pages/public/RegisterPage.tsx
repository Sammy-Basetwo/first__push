import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { AlertCircle, BadgeCheck, BadgeX } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { getErrorMessage, getErrorStatus } from '../../api/client'
import { registerMember } from '../../api/members'
import { verifyStudentEnrollment } from '../../api/external'
import AuthCard from '../../components/AuthCard'
import Button from '../../components/Button'
import TextField from '../../components/TextField'
import { useToast } from '../../components/Toast'
import type { MemberType } from '../../types'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?\d{9,15}$/

type FieldErrors = Partial<Record<'regNo' | 'fullName' | 'email' | 'phone', string>>

export default function RegisterPage() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [regNo, setRegNo] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [memberType, setMemberType] = useState<MemberType>('student')
  const [errors, setErrors] = useState<FieldErrors>({})

  const register = useMutation({
    mutationFn: registerMember,
    onSuccess: (member) => {
      toast.success('Account created. You can log in now.')
      navigate('/login', { replace: true, state: { registeredEmail: member.email || email } })
    },
  })

  // Optional check against the student registry. Never blocks registration.
  const verify = useMutation({ mutationFn: verifyStudentEnrollment })

  if (isAuthenticated) return <Navigate to="/" replace />

  const onVerify = () => {
    const value = regNo.trim()
    if (!value) {
      setErrors((prev) => ({ ...prev, regNo: 'Enter your registration number first.' }))
      return
    }
    setErrors((prev) => ({ ...prev, regNo: undefined }))
    verify.mutate(value)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next: FieldErrors = {}
    if (!regNo.trim()) next.regNo = 'Enter your registration number.'
    else if (regNo.trim().length > 30) next.regNo = 'Maximum 30 characters.'
    if (!fullName.trim()) next.fullName = 'Enter your full name.'
    else if (fullName.trim().length > 150) next.fullName = 'Maximum 150 characters.'
    if (!email.trim()) next.email = 'Enter your email.'
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid email address.'
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) {
      next.phone = 'Use digits only, e.g. 0700000000.'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return

    register.mutate({
      regNo: regNo.trim(),
      fullName: fullName.trim(),
      email: email.trim(),
      memberType,
      ...(phone.trim() && { phone: phone.trim() }),
      ...(password && { password }),
    })
  }

  const registerError =
    getErrorStatus(register.error) === 409
      ? 'This registration number or email is already registered. Try logging in.'
      : register.error
        ? getErrorMessage(register.error)
        : null

  return (
    <AuthCard
      wide
      title="Create your account"
      subtitle="Join the Kisii University Library"
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {registerError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{registerError}</span>
          </div>
        )}

        <div>
          <TextField
            label="Registration number"
            required
            maxLength={30}
            placeholder="CS/0001/2022"
            value={regNo}
            onChange={(e) => {
              setRegNo(e.target.value)
              verify.reset()
            }}
            error={errors.regNo}
            action={
              <Button
                variant="ghost"
                onClick={onVerify}
                loading={verify.isPending}
                aria-label="Verify enrollment for this registration number"
              >
                Verify
              </Button>
            }
          />
          <div aria-live="polite" className="mt-1 text-xs">
            {verify.data?.enrolled === true && (
              <p className="flex items-center gap-1 text-success-fg">
                <BadgeCheck size={14} aria-hidden="true" /> Enrollment confirmed.
              </p>
            )}
            {verify.data?.enrolled === false && (
              <p className="flex items-center gap-1 text-warning-fg">
                <BadgeX size={14} aria-hidden="true" /> This number is not enrolled.
              </p>
            )}
            {verify.isError && (
              <p className="text-danger-fg">{getErrorMessage(verify.error)}</p>
            )}
          </div>
        </div>

        <TextField
          label="Full name"
          required
          maxLength={150}
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />
        <TextField
          label="Email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Phone"
            type="tel"
            autoComplete="tel"
            placeholder="0700000000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
          />
          <div>
            <label htmlFor="memberType" className="label-caps mb-1.5 block">
              Member type
            </label>
            <select
              id="memberType"
              value={memberType}
              onChange={(e) => setMemberType(e.target.value as MemberType)}
              className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm"
            >
              <option value="student">Student</option>
              <option value="staff">Staff</option>
            </select>
          </div>
        </div>

        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Button type="submit" loading={register.isPending} className="w-full">
          Create account
        </Button>
      </form>
    </AuthCard>
  )
}
