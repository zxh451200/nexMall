import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

export type MemberStatus = 'active' | 'disabled'

export interface MallMember {
  id: string
  email: string
  nickname: string
  phone?: string
  market: string
  locale: string
  status: MemberStatus
  emailVerified: boolean
  spendMinor: number
  createdAt: string
}

export type MemberQuery = PageQuery & { keyword?: string; status?: MemberStatus }

const KEY = ['mall-member'] as const

export function useMemberList(query: MemberQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query],
    queryFn: () => api.get<Page<MallMember>>('/members', query),
    placeholderData: keepPreviousData,
  })
}

/** 停用即时生效：后端同时把 token_version +1，让在发令牌全部失效。 */
export function useSetMemberStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: MemberStatus }) =>
      api.put<MallMember>(`/members/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
