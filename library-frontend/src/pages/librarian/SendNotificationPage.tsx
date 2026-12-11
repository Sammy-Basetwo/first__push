import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Mail, MessageSquare } from 'lucide-react'
import { getErrorMessage } from '../../api/client'
import {
  notificationKeys,
  sendEmailNotification,
  sendSmsNotification,
} from '../../api/notifications'
import Button from '../../components/Button'
import MemberSelect from '../../components/MemberSelect'
import TextField from '../../components/TextField'
import { useToast } from '../../components/Toast'

type Channel = 'email' | 'sms'
type Errors = Partial<Record<'memberId' | 'subject' | 'message', string>>

const CHANNELS: Array<{ value: Channel; label: string; icon: typeof Mail }> = [
  { value: 'email', label: 'Email', icon: Mail },
  { value: 'sms', label: 'SMS', icon: MessageSquare },
]

export default function SendNotificationPage() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [channel, setChannel] = useState<Channel>('email')
  const [memberId, setMemberId] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<Errors>({})

  const send = useMutation({
    mutationFn: async () => {
      const base = { memberId: Number(memberId), message: message.trim() }
      return channel === 'email'
        ? sendEmailNotification({ ...base, subject: subject.trim() })
        : sendSmsNotification(base)
    },
    // 202 = accepted for processing, not necessarily delivered yet.
    onSuccess: () => {
      toast.success(channel === 'email' ? 'Email queued.' : 'SMS queued.')
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
      setSubject('')
      setMessage('')
    },
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!memberId) next.memberId = 'Choose a member.'
    if (channel === 'email') {
      if (!subject.trim()) next.subject = 'Enter a subject.'
      else if (subject.trim().length > 200) next.subject = 'Maximum 200 characters.'
    }
    if (!message.trim()) next.message = 'Enter a message.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    send.mutate()
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-line bg-surface p-6 shadow-sm"
    >
      <div>
        <h2 className="card-title">Send a notification</h2>
        <p className="mt-0.5 text-muted">
          Messages are queued and delivered in the background.
        </p>
      </div>

      <fieldset>
        <legend className="label-caps mb-1.5">Channel</legend>
        <div className="inline-flex rounded-xl border border-line p-1">
          {CHANNELS.map(({ value, label, icon: Icon }) => (
            <label
              key={value}
              className={`flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
                channel === value ? 'bg-brand-gradient text-white' : 'text-muted hover:text-fg'
              }`}
            >
              <input
                type="radio"
                name="channel"
                value={value}
                checked={channel === value}
                onChange={() => {
                  setChannel(value)
                  send.reset()
                }}
                className="sr-only"
              />
              <Icon size={16} aria-hidden="true" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {send.isError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{getErrorMessage(send.error)}</span>
        </div>
      )}

      <MemberSelect
        label="Member"
        required
        value={memberId}
        onChange={setMemberId}
        error={errors.memberId}
      />

      {channel === 'email' && (
        <TextField
          label="Subject"
          required
          maxLength={200}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          error={errors.subject}
        />
      )}

      <div>
        <label htmlFor="notify-message" className="label-caps mb-1.5 block">
          Message <span aria-hidden="true">*</span>
        </label>
        <textarea
          id="notify-message"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={errors.message ? true : undefined}
          className={`w-full rounded-xl border bg-surface px-3 py-2.5 text-sm ${
            errors.message ? 'border-danger-fg' : 'border-line'
          }`}
        />
        {errors.message && <p className="mt-1 text-xs text-danger-fg">{errors.message}</p>}
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={send.isPending}>
          {send.isError ? 'Try again' : `Send ${channel === 'email' ? 'email' : 'SMS'}`}
        </Button>
      </div>
    </form>
  )
}
