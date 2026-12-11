import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle } from 'lucide-react'
import { getErrorMessage, getErrorStatus } from '../../api/client'
import { memberKeys, registerMember, updateMember } from '../../api/members'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import TextField from '../../components/TextField'
import { useToast } from '../../components/Toast'
import type { Member, MemberPatch, MemberType } from '../../types'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?\d{9,15}$/

type Errors = Partial<Record<'regNo' | 'fullName' | 'email' | 'phone', string>>

function ErrorLine({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg"
    >
      <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

/* ---------------- View ---------------- */

export function MemberViewModal({
  member,
  onClose,
  onEdit,
}: {
  member: Member
  onClose: () => void
  onEdit: () => void
}) {
  const rows: Array<[string, string | undefined]> = [
    ['Registration number', member.regNo],
    ['Full name', member.fullName],
    ['Email', member.email],
    ['Phone', member.phone],
    ['Member type', member.memberType],
  ]
  return (
    <Modal title="Member details" onClose={onClose}>
      <dl className="space-y-3">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="label-caps text-muted">{label}</dt>
            <dd className="mt-0.5 font-medium">{value || '—'}</dd>
          </div>
        ))}
        <div>
          <dt className="label-caps text-muted">Status</dt>
          <dd className="mt-1">
            <StatusBadge tone={member.isActive === false ? 'danger' : 'success'}>
              {member.isActive === false ? 'Deactivated' : 'Active'}
            </StatusBadge>
          </dd>
        </div>
      </dl>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
        <Button onClick={onEdit}>Edit</Button>
      </div>
    </Modal>
  )
}

/* ---------------- Edit ---------------- */

export function MemberEditModal({ member, onClose }: { member: Member; onClose: () => void }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [fullName, setFullName] = useState(member.fullName)
  const [email, setEmail] = useState(member.email)
  const [phone, setPhone] = useState(member.phone ?? '')
  const [errors, setErrors] = useState<Errors>({})

  const save = useMutation({
    mutationFn: (patch: MemberPatch) => updateMember(member.id, patch),
    onSuccess: () => {
      toast.success('Member updated.')
      queryClient.invalidateQueries({ queryKey: memberKeys.all })
      onClose()
    },
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!fullName.trim()) next.fullName = 'Enter a full name.'
    else if (fullName.trim().length > 150) next.fullName = 'Maximum 150 characters.'
    if (!email.trim()) next.email = 'Enter an email.'
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid email address.'
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) {
      next.phone = 'Use digits only, e.g. 0700000000.'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const patch: MemberPatch = {
      ...(fullName.trim() !== member.fullName && { fullName: fullName.trim() }),
      ...(email.trim() !== member.email && { email: email.trim() }),
      ...(phone.trim() !== (member.phone ?? '') && { phone: phone.trim() }),
    }
    if (Object.keys(patch).length === 0) {
      onClose()
      return
    }
    save.mutate(patch)
  }

  return (
    <Modal title={`Edit ${member.regNo}`} onClose={onClose} dismissable={!save.isPending}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {save.isError && <ErrorLine message={getErrorMessage(save.error)} />}
        <TextField
          label="Full name"
          required
          maxLength={150}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />
        <TextField
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <TextField
          label="Phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errors.phone}
        />
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/* ---------------- Register ---------------- */

export function MemberRegisterModal({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [regNo, setRegNo] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [memberType, setMemberType] = useState<MemberType>('student')
  const [errors, setErrors] = useState<Errors>({})

  const register = useMutation({
    mutationFn: registerMember,
    onSuccess: () => {
      toast.success('Member registered.')
      queryClient.invalidateQueries({ queryKey: memberKeys.all })
      onClose()
    },
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!regNo.trim()) next.regNo = 'Enter a registration number.'
    else if (regNo.trim().length > 30) next.regNo = 'Maximum 30 characters.'
    if (!fullName.trim()) next.fullName = 'Enter a full name.'
    else if (fullName.trim().length > 150) next.fullName = 'Maximum 150 characters.'
    if (!email.trim()) next.email = 'Enter an email.'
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

  const message =
    getErrorStatus(register.error) === 409
      ? 'This registration number or email is already registered.'
      : register.error
        ? getErrorMessage(register.error)
        : null

  return (
    <Modal title="Register a member" onClose={onClose} dismissable={!register.isPending}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {message && <ErrorLine message={message} />}
        <TextField
          label="Registration number"
          required
          maxLength={30}
          placeholder="CS/0001/2022"
          value={regNo}
          onChange={(e) => setRegNo(e.target.value)}
          error={errors.regNo}
        />
        <TextField
          label="Full name"
          required
          maxLength={150}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />
        <TextField
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
          />
          <div>
            <label htmlFor="reg-member-type" className="label-caps mb-1.5 block">
              Member type
            </label>
            <select
              id="reg-member-type"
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
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={register.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={register.isPending}>
            Register
          </Button>
        </div>
      </form>
    </Modal>
  )
}
