import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { getErrorMessage } from '../../api/client'
import { memberKeys, updateMember } from '../../api/members'
import Button from '../../components/Button'
import ErrorBox from '../../components/ErrorBox'
import StatusBadge from '../../components/StatusBadge'
import TextField from '../../components/TextField'
import { useToast } from '../../components/Toast'
import { useCurrentMember } from '../../hooks/useCurrentMember'
import type { Member, MemberPatch } from '../../types'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?\d{9,15}$/

type Errors = Partial<Record<'fullName' | 'email' | 'phone', string>>

function ReadOnly({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="label-caps text-muted">{label}</dt>
      <dd className="mt-1 font-medium">{value || '—'}</dd>
    </div>
  )
}

function ProfileForm({ member }: { member: Member }) {
  const { role } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const [fullName, setFullName] = useState(member.fullName)
  const [email, setEmail] = useState(member.email)
  const [phone, setPhone] = useState(member.phone ?? '')
  const [errors, setErrors] = useState<Errors>({})

  const save = useMutation({
    mutationFn: (patch: MemberPatch) => updateMember(member.id, patch),
    onSuccess: (updated) => {
      queryClient.setQueryData(memberKeys.detail(member.id), updated)
      toast.success('Profile updated.')
    },
  })

  // Only send what changed.
  const patch: MemberPatch = {
    ...(fullName.trim() !== member.fullName && { fullName: fullName.trim() }),
    ...(email.trim() !== member.email && { email: email.trim() }),
    ...(phone.trim() !== (member.phone ?? '') && { phone: phone.trim() }),
  }
  const dirty = Object.keys(patch).length > 0

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!fullName.trim()) next.fullName = 'Enter your full name.'
    else if (fullName.trim().length > 150) next.fullName = 'Maximum 150 characters.'
    if (!email.trim()) next.email = 'Enter your email.'
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid email address.'
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) {
      next.phone = 'Use digits only, e.g. 0700000000.'
    }
    setErrors(next)
    if (Object.keys(next).length > 0 || !dirty) return
    save.mutate(patch)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <form
        onSubmit={onSubmit}
        noValidate
        className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-sm"
      >
        <h2 className="card-title">Your details</h2>

        {save.isError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{getErrorMessage(save.error)}</span>
          </div>
        )}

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
        <TextField
          label="Phone"
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errors.phone}
        />

        <div className="flex justify-end">
          <Button type="submit" loading={save.isPending} disabled={!dirty}>
            Save changes
          </Button>
        </div>
      </form>

      <section aria-labelledby="account-heading" className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <h2 id="account-heading" className="card-title">
          Account
        </h2>
        <dl className="mt-4 space-y-4">
          <ReadOnly label="Registration number" value={member.regNo} />
          <ReadOnly label="Member type" value={member.memberType} />
          <ReadOnly label="Role" value={role ?? undefined} />
          <div>
            <dt className="label-caps text-muted">Status</dt>
            <dd className="mt-1">
              <StatusBadge tone={member.isActive === false ? 'danger' : 'success'}>
                {member.isActive === false ? 'Deactivated' : 'Active'}
              </StatusBadge>
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-muted">
          Your registration number cannot be changed. Ask a librarian if it is wrong.
        </p>
      </section>
    </div>
  )
}

export default function ProfilePage() {
  const member = useCurrentMember()

  if (member.isPending) {
    return (
      <div role="status" className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <span className="sr-only">Loading profile</span>
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-sm">
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i} className="skeleton block h-10 w-full" />
          ))}
        </div>
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-sm">
          {Array.from({ length: 3 }, (_, i) => (
            <span key={i} className="skeleton block h-8 w-full" />
          ))}
        </div>
      </div>
    )
  }
  if (member.isError) return <ErrorBox error={member.error} onRetry={() => member.refetch()} />

  // key resets the form if the member data is replaced
  return <ProfileForm key={member.data.id} member={member.data} />
}
