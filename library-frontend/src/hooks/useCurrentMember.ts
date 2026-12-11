import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { getMember, memberKeys } from '../api/members'

/**
 * The logged-in member (name, regNo, email...).
 * The memberId always comes from the auth context, never from the user.
 */
export function useCurrentMember() {
  const { memberId } = useAuth()

  return useQuery({
    queryKey: memberKeys.detail(memberId ?? 0),
    queryFn: () => getMember(memberId as number),
    enabled: memberId !== null,
    staleTime: 5 * 60 * 1000,
  })
}
