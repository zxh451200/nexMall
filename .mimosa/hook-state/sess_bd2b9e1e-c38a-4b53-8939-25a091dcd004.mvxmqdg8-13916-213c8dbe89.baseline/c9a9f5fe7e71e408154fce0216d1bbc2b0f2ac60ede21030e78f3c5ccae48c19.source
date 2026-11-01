import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

export interface MerchantKYC {
  id: string
  tenantId: string
  legalName: string
  registrationNo: string
  country: string
  businessType: string
  contactName: string
  contactPhone: string
  contactEmail: string
  docType: string
  docNo: string
  documents: string[]
  payoutBankName: string
  payoutAccountName: string
  payoutAccountNo: string
  /** draft / pending / approved / rejected */
  status: string
  reviewNote: string
  submittedAt?: string | null
  reviewedAt?: string | null
  updatedAt: string
  editable: boolean
}

export type KYCForm = Omit<
  MerchantKYC,
  'id' | 'tenantId' | 'status' | 'reviewNote' | 'submittedAt' | 'reviewedAt' | 'updatedAt' | 'editable'
>

const KEY = ['merchant', 'kyc'] as const

export function useKYC() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<MerchantKYC>('/merchant/kyc'),
    placeholderData: keepPreviousData,
  })
}

export function useSaveKYC() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: KYCForm) => api.put<MerchantKYC>('/merchant/kyc', body),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  })
}

export function useSubmitKYC() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<MerchantKYC>('/merchant/kyc/submit'),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  })
}

export type AdminKYCQuery = PageQuery & { status?: string }

export function useAdminKYCList(query: AdminKYCQuery) {
  return useQuery({
    queryKey: [...KEY, 'admin', query],
    queryFn: () => api.get<Page<MerchantKYC>>('/admin/kycs', query),
    placeholderData: keepPreviousData,
  })
}

export function useReviewKYC() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: 'approve' | 'reject'; note?: string }) =>
      api.post<MerchantKYC>(`/admin/kycs/${id}/${action}`, { note: note ?? '' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
