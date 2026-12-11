import { useQuery } from '@tanstack/react-query'
import { listMembers, memberKeys } from '../api/members'

/**
 * The first 100 members, for dropdowns and for turning a memberId into a name.
 * Librarians only. The spec has no member search, so this is the simple option.
 */
export function useMemberDirectory() {
  const query = useQuery({
    queryKey: memberKeys.list({ limit: 100 }),
    queryFn: () => listMembers({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  })
  const members = query.data?.data ?? []
  const nameOf = (id?: number) =>
    members.find((m) => m.id === id)?.fullName ?? `Member #${id}`
  return { query, members, nameOf }
}
