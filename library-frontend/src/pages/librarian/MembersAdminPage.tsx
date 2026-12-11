import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, Pencil, UserPlus, UserX, Users } from 'lucide-react'
import { getErrorMessage } from '../../api/client'
import { deactivateMember, listMembers, memberKeys } from '../../api/members'
import Button from '../../components/Button'
import ConfirmDialog from '../../components/ConfirmDialog'
import EmptyState from '../../components/EmptyState'
import ErrorBox from '../../components/ErrorBox'
import Loading from '../../components/Loading'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import type { Member } from '../../types'
import { MemberEditModal, MemberRegisterModal, MemberViewModal } from './MemberModals'

const PAGE_SIZE = 10

type Modal =
  | { type: 'register' }
  | { type: 'view'; member: Member }
  | { type: 'edit'; member: Member }
  | null

export default function MembersAdminPage() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<Modal>(null)
  const [toDeactivate, setToDeactivate] = useState<Member | null>(null)

  // The dashboard's "Register Member" button links here with ?new=1.
  useEffect(() => {
    if (params.get('new')) {
      setModal({ type: 'register' })
      setParams({}, { replace: true })
    }
  }, [params, setParams])

  const listParams = { page, limit: PAGE_SIZE }
  const members = useQuery({
    queryKey: memberKeys.list(listParams),
    queryFn: () => listMembers(listParams),
    placeholderData: keepPreviousData,
  })

  const deactivate = useMutation({
    mutationFn: deactivateMember,
    onSuccess: () => {
      toast.success('Member deactivated.')
      queryClient.invalidateQueries({ queryKey: memberKeys.all })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setToDeactivate(null),
  })

  const items = members.data?.data ?? []
  const total = members.data?.meta?.total ?? items.length

  return (
    <div>
      <div className="mb-6 flex justify-end">
        <Button onClick={() => setModal({ type: 'register' })}>
          <UserPlus size={16} aria-hidden="true" />
          Register member
        </Button>
      </div>

      {members.isPending ? (
        <Loading variant="table" rows={6} label="Loading members" />
      ) : members.isError ? (
        <ErrorBox error={members.error} onRetry={() => members.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No members yet"
          description="Registered members will be listed here."
          action={<Button onClick={() => setModal({ type: 'register' })}>Register member</Button>}
        />
      ) : (
        <>
          <div
            className={`overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm ${
              members.isPlaceholderData ? 'opacity-60' : ''
            }`}
          >
            <table className="w-full min-w-[720px] text-left text-sm">
              <caption className="sr-only">Library members</caption>
              <thead>
                <tr className="border-b border-line text-muted">
                  {['Member', 'Reg. no.', 'Type', 'Status', 'Actions'].map((h) => (
                    <th key={h} scope="col" className="label-caps px-4 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((m) => (
                  <tr key={m.id} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{m.fullName}</p>
                      <p className="text-xs text-muted">{m.email}</p>
                    </td>
                    <td className="px-4 py-3 text-muted">{m.regNo}</td>
                    <td className="px-4 py-3 capitalize text-muted">{m.memberType ?? '—'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={m.isActive === false ? 'danger' : 'success'}>
                        {m.isActive === false ? 'Deactivated' : 'Active'}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setModal({ type: 'view', member: m })}
                          aria-label={`View ${m.fullName}`}
                        >
                          <Eye size={14} aria-hidden="true" />
                          View
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setModal({ type: 'edit', member: m })}
                          aria-label={`Edit ${m.fullName}`}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          Edit
                        </Button>
                        {m.isActive !== false && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setToDeactivate(m)}
                            aria-label={`Deactivate ${m.fullName}`}
                          >
                            <UserX size={14} aria-hidden="true" />
                            Deactivate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} limit={PAGE_SIZE} total={total} onPageChange={setPage} />
        </>
      )}

      {modal?.type === 'register' && <MemberRegisterModal onClose={() => setModal(null)} />}
      {modal?.type === 'view' && (
        <MemberViewModal
          member={modal.member}
          onClose={() => setModal(null)}
          onEdit={() => setModal({ type: 'edit', member: modal.member })}
        />
      )}
      {modal?.type === 'edit' && (
        <MemberEditModal
          key={modal.member.id}
          member={modal.member}
          onClose={() => setModal(null)}
        />
      )}

      <ConfirmDialog
        open={toDeactivate !== null}
        title="Deactivate this member?"
        message={
          <>
            <strong className="text-fg">{toDeactivate?.fullName}</strong> will no longer be able to
            borrow books. The spec has no way to reactivate a member.
          </>
        }
        confirmLabel="Deactivate"
        destructive
        loading={deactivate.isPending}
        onConfirm={() => toDeactivate && deactivate.mutate(toDeactivate.id)}
        onCancel={() => setToDeactivate(null)}
      />
    </div>
  )
}
