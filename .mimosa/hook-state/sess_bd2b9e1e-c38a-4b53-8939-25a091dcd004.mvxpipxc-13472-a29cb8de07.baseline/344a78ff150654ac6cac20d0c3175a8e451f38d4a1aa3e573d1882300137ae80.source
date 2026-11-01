import { defineMock } from '@/framework/request/mock'

import type { KYCForm, MerchantKYC } from './api'

const EMPTY: KYCForm = {
  legalName: '',
  registrationNo: '',
  country: '',
  businessType: '',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  docType: 'business_license',
  docNo: '',
  documents: [],
  payoutBankName: '',
  payoutAccountName: '',
  payoutAccountNo: '',
}

let state: KYCForm = {
  ...EMPTY,
  legalName: 'NexMall Demo Ltd',
  registrationNo: '91310000TEST0001',
  country: 'CN',
  businessType: 'retail',
  contactName: 'Demo Owner',
  contactPhone: '13800000000',
  contactEmail: 'kyc@example.com',
  docNo: 'BL-001',
  documents: ['/uploads/license.pdf'],
  payoutBankName: 'Bank of Test',
  payoutAccountName: 'NexMall Demo Ltd',
  payoutAccountNo: '6222000000000000',
}
let status = 'pending'
let reviewNote = ''
let adminNote = ''

const view = (): MerchantKYC => ({
  id: '1880000000000000001',
  tenantId: '1880000000000000000',
  ...state,
  status,
  reviewNote,
  submittedAt: status === 'draft' ? null : new Date().toISOString(),
  reviewedAt: status === 'approved' || status === 'rejected' ? new Date().toISOString() : null,
  updatedAt: new Date().toISOString(),
  editable: status === 'draft' || status === 'rejected',
})

defineMock([
  { method: 'GET', url: '/merchant/kyc', handler: () => view() },
  {
    method: 'PUT',
    url: '/merchant/kyc',
    handler: ({ body }) => {
      state = { ...EMPTY, ...(body as KYCForm) }
      return view()
    },
  },
  {
    method: 'POST',
    url: '/merchant/kyc/submit',
    handler: () => {
      status = 'pending'
      reviewNote = ''
      return view()
    },
  },
  {
    method: 'GET',
    url: '/admin/kycs',
    handler: ({ query }) => {
      const filter = String(query.status ?? '').trim()
      const rows = filter && filter !== status ? [] : [view()]
      return { list: rows, total: rows.length, page: Number(query.page ?? 1), pageSize: Number(query.pageSize ?? 10) }
    },
  },
  {
    method: 'POST',
    url: '/admin/kycs/:id/approve',
    handler: () => {
      status = 'approved'
      reviewNote = adminNote || 'approved'
      return view()
    },
  },
  {
    method: 'POST',
    url: '/admin/kycs/:id/reject',
    handler: ({ body }) => {
      status = 'rejected'
      adminNote = String((body as { note?: string })?.note ?? '')
      reviewNote = adminNote
      return view()
    },
  },
])