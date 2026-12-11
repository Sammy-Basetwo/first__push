import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AlertCircle, CalendarClock, Wallet } from 'lucide-react'
import { getErrorMessage } from '../../api/client'
import { calculateFine } from '../../api/fines'
import Button from '../../components/Button'
import StatCard from '../../components/StatCard'
import TextField from '../../components/TextField'
import { formatKes } from '../../utils/format'

export default function FinesCalculatorPage() {
  const [loanId, setLoanId] = useState('')
  const [error, setError] = useState<string>()

  const calc = useMutation({ mutationFn: calculateFine })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^[1-9]\d*$/.test(loanId.trim())) {
      setError('Enter a loan number, like 12.')
      return
    }
    setError(undefined)
    calc.mutate(Number(loanId.trim()))
  }

  const result = calc.data

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <form
        onSubmit={onSubmit}
        noValidate
        className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-sm"
      >
        <div>
          <h2 className="card-title">Calculate a fine</h2>
          <p className="mt-0.5 text-muted">
            Enter a loan number to see how many days it is overdue and what the fine would be.
            This only calculates. It does not create or charge a fine.
          </p>
        </div>

        {calc.isError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{getErrorMessage(calc.error)}</span>
          </div>
        )}

        <TextField
          label="Loan number"
          required
          inputMode="numeric"
          placeholder="1"
          value={loanId}
          onChange={(e) => {
            setLoanId(e.target.value)
            calc.reset()
          }}
          error={error}
          action={
            <Button type="submit" loading={calc.isPending}>
              Calculate
            </Button>
          }
        />
      </form>

      {result && (
        <div aria-live="polite" className="space-y-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard
              label="Days overdue"
              value={result.daysOverdue ?? 0}
              hint={`Loan #${result.loanId}`}
              icon={CalendarClock}
            />
            <StatCard
              label="Fine (KES)"
              value={formatKes(result.amount)}
              icon={Wallet}
              tone="accent"
            />
          </div>
          {(result.amount ?? 0) === 0 && (
            <p className="text-muted">This loan is not overdue, so there is no fine.</p>
          )}
        </div>
      )}
    </div>
  )
}
