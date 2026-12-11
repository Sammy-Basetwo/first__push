import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Loader2, Smartphone } from 'lucide-react'
import { getErrorMessage } from '../../api/client'
import { initiateMpesaPayment } from '../../api/external'
import { fineKeys, getFine } from '../../api/fines'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import TextField from '../../components/TextField'
import { useToast } from '../../components/Toast'
import { formatKes } from '../../utils/format'
import type { Fine } from '../../types'

const POLL_EVERY_MS = 4000
const MAX_CHECKS = 8 // about 32 seconds

type Phase = 'form' | 'waiting' | 'paid' | 'timeout'

/** 0712 345 678, +254712345678 and 712345678 all become 254712345678. */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/[\s+-]/g, '')
  if (digits.startsWith('0')) return `254${digits.slice(1)}`
  if (digits.startsWith('7')) return `254${digits}`
  return digits
}

const MSISDN = /^2547\d{8}$/

interface PayFineModalProps {
  fine: Fine
  onClose: () => void
}

/** Mount with key={fine.id} so every fine starts on a clean form. */
export default function PayFineModal({ fine, onClose }: PayFineModalProps) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [phone, setPhone] = useState('')
  const [phoneError, setPhoneError] = useState<string>()
  const [phase, setPhase] = useState<Phase>('form')

  const initiate = useMutation({
    mutationFn: initiateMpesaPayment,
    onSuccess: () => setPhase('waiting'),
  })

  // After the prompt is sent, refetch the fine every few seconds until it is paid.
  useEffect(() => {
    if (phase !== 'waiting' || fine.id === undefined) return
    let checks = 0
    const timer = window.setInterval(async () => {
      checks += 1
      try {
        const latest = await getFine(fine.id as number)
        if (latest.status === 'paid') setPhase('paid')
      } catch {
        /* keep trying until the time is up */
      }
      if (checks >= MAX_CHECKS) setPhase((p) => (p === 'waiting' ? 'timeout' : p))
    }, POLL_EVERY_MS)
    return () => window.clearInterval(timer)
  }, [phase, fine.id])

  useEffect(() => {
    if (phase !== 'paid') return
    toast.success('Payment received. Thank you!')
    queryClient.invalidateQueries({ queryKey: fineKeys.all })
  }, [phase, toast, queryClient])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const msisdn = normalizePhone(phone)
    if (!MSISDN.test(msisdn)) {
      setPhoneError('Enter a Safaricom number like 2547XXXXXXXX.')
      return
    }
    setPhoneError(undefined)
    initiate.mutate({ fineId: fine.id as number, phone: msisdn })
  }

  const close = () => {
    // Even if we never saw "paid", the payment may have gone through: refresh the list.
    if (phase === 'waiting' || phase === 'timeout') {
      queryClient.invalidateQueries({ queryKey: fineKeys.all })
    }
    onClose()
  }

  return (
    <Modal title="Pay fine with M-Pesa" onClose={close} dismissable={!initiate.isPending}>
      <p className="text-muted">
        Amount: <strong className="text-fg">KES {formatKes(fine.amount)}</strong>
      </p>

      {phase === 'form' && (
        <form onSubmit={onSubmit} noValidate className="mt-4 space-y-4">
          <TextField
            label="M-Pesa phone number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="2547XXXXXXXX"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={phoneError}
            hint="You will get a prompt on this phone."
          />
          {initiate.isError && (
            <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg">
              {getErrorMessage(initiate.error)}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={close} disabled={initiate.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={initiate.isPending}>
              Send prompt
            </Button>
          </div>
        </form>
      )}

      {phase === 'waiting' && (
        <div role="status" aria-live="polite" className="mt-6 flex flex-col items-center text-center">
          <Smartphone size={32} className="text-primary" aria-hidden="true" />
          <p className="mt-3 font-semibold">Check your phone to enter your M-Pesa PIN</p>
          <p className="mt-1 flex items-center gap-2 text-muted">
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            Waiting for confirmation…
          </p>
        </div>
      )}

      {phase === 'paid' && (
        <div role="status" className="mt-6 flex flex-col items-center text-center">
          <CheckCircle2 size={32} className="text-success-fg" aria-hidden="true" />
          <p className="mt-3 font-semibold">Fine settled</p>
          <Button className="mt-5" onClick={onClose}>
            Done
          </Button>
        </div>
      )}

      {phase === 'timeout' && (
        <div role="status" className="mt-6 text-center">
          <p className="font-semibold">We have not seen the payment yet</p>
          <p className="mt-1 text-muted">
            If you entered your PIN, it can take a minute. You can check again.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button variant="ghost" onClick={close}>
              Close
            </Button>
            <Button onClick={() => setPhase('waiting')}>Check again</Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
