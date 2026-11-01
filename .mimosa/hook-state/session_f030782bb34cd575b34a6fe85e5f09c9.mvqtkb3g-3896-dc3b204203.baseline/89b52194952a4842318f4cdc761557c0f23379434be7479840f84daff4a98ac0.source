import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

export type ReviewStatus = 'published' | 'hidden'

export interface Review {
  id: string
  productId: string
  skuId: string
  memberId: string
  orderId: string
  rating: number
  content: string
  authorName: string
  status: ReviewStatus
  createdAt: string
}

export type ReviewQuery = PageQuery & { status?: ReviewStatus; productId?: string }

const KEY = ['review'] as const

export function useReviewList(query: ReviewQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query],
    queryFn: () => api.get<Page<Review>>('/reviews', query),
    placeholderData: keepPreviousData,
  })
}

/** hidden 后前台立即不可见；published 恢复展示。 */
export function useSetReviewStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReviewStatus }) =>
      api.put<Review>(`/reviews/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/reviews/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
