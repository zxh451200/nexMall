import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, http } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

export interface CommissionRule {
  id: string
  categoryId: string
  /** 佣金比例，基点（500 = 5%）。 */
  rateBp: number
  /** 固定佣金，最小货币单位。 */
  fixedMinor: number
  currency: string
  status: string
}

export interface CommissionRuleForm {
  categoryId: string
  /** 基点：500 = 5%，10000 = 100%。 */
  rateBp: number
  fixedMinor: number
  currency: string
  status: string
}

export interface Settlement {
  id: string
  /** YYYY-MM-DD */
  periodStart: string
  /** YYYY-MM-DD */
  periodEnd: string
  grossMinor: number
  commissionMinor: number
  refundMinor: number
  netMinor: number
  orderCount: number
  currency: string
  currencyExpert: number
  /** draft / confirmed / paid */
  status: string
}

export interface SettlementItem {
  orderNo: string
  grossMinor: number
  commissionMinor: number
  refundedMinor: number
  netMinor: number
}

export interface SettlementDetail extends Settlement {
  /** 明细行；后端详情接口返回。 */
  items?: SettlementItem[]
}

export interface GenerateSettlementForm {
  /** YYYY-MM-DD */
  periodStart: string
  /** YYYY-MM-DD */
  periodEnd: string
}

export interface ReconciliationLine {
  orderId: string
  orderNo: string
  grossMinor: number
  commissionMinor: number
  refundedMinor: number
  netMinor: number
}

/** 对账差异：只做人工核对，不影响 409 闸门。 */
export interface ReconciliationDiscrepancy {
  type: string
  orderNo?: string
  orderId?: string
  expectedMinor?: number
  actualMinor?: number
  detail?: string
}

/** 对账明细汇总；对账不平（HTTP 409）时接口直接报错，不返回半成品。 */
export interface Reconciliation {
  settlementId: string
  currency: string
  currencyExpert: number
  lines: ReconciliationLine[]
  grossMinor: number
  commissionMinor: number
  refundMinor: number
  netMinor: number
  orderCount: number
  generatedAt: string
  discrepancies?: ReconciliationDiscrepancy[]
  discrepancyCount?: number
}

export type SettlementQuery = PageQuery & { status?: string }

export interface PayoutItem {
  settlementId: string
  /** YYYY-MM-DD */
  periodStart: string
  /** YYYY-MM-DD */
  periodEnd: string
  amountMinor: number
  currency: string
  currencyExpert: number
}

export interface PayoutBatch {
  id: string
  batchNo: string
  /** draft / paid / cancelled */
  status: string
  totalMinor: number
  currency: string
  currencyExpert: number
  settlementCount: number
  method: string
  note: string
  receiptNo: string
  paidAt?: string | null
  createdAt: string
  items?: PayoutItem[]
}

export interface CreatePayoutForm {
  settlementIds: string[]
  method?: string
  note?: string
}

export interface PayPayoutForm {
  receiptNo: string
  note?: string
}

export function usePayoutList(query: PageQuery) {
  return useQuery({
    queryKey: [...KEY, 'payouts', query],
    queryFn: () => api.get<Page<PayoutBatch>>('/payouts', query),
    placeholderData: keepPreviousData,
  })
}

export function usePayoutDetail(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'payout', id],
    queryFn: () => api.get<PayoutBatch>(`/payouts/${id}`),
    enabled: !!id,
  })
}

export function useCreatePayout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreatePayoutForm) => api.post<PayoutBatch>('/payouts', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function usePayPayout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & PayPayoutForm) =>
      api.post<PayoutBatch>(`/payouts/${id}/pay`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useCancelPayout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post<PayoutBatch>(`/payouts/${id}/cancel`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export type SettlementTargetStatus = 'confirmed' | 'paid'

const KEY = ['settlement'] as const

export function useCommissionRules() {
  return useQuery({
    queryKey: [...KEY, 'commission-rules'],
    queryFn: () => api.get<CommissionRule[]>('/commission-rules'),
  })
}

export function useSaveCommissionRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: CommissionRuleForm }) =>
      id
        ? api.put<CommissionRule>(`/commission-rules/${id}`, data)
        : api.post<CommissionRule>('/commission-rules', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useSettlementList(query: SettlementQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query],
    queryFn: () => api.get<Page<Settlement>>('/settlements', query),
    placeholderData: keepPreviousData,
  })
}

export function useSettlement(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'detail', id],
    queryFn: () => api.get<SettlementDetail>(`/settlements/${id}`),
    enabled: !!id,
  })
}

export function useGenerateSettlements() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: GenerateSettlementForm) => api.post<unknown>('/settlements/generate', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useUpdateSettlementStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: SettlementTargetStatus }) =>
      api.put<Settlement>(`/settlements/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

/**
 * 对账明细汇总。
 *
 * 409 表示对账不平，是确定性业务结果：既不重试，也不弹全局 toast（由详情弹窗里的错误条展示后端 message），
 * 所以这里用 silent 关闭拦截器的默认提示，避免一次失败弹两层。
 */
export function useReconciliation(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'reconciliation', id],
    queryFn: () => api.get<Reconciliation>(`/settlements/${id}/reconciliation`, undefined, { silent: true }),
    enabled: !!id,
    retry: false,
  })
}

/** 从 Content-Disposition 里取文件名；缺失或非法时退回约定名。 */
function filenameFromDisposition(header: unknown, fallback: string) {
  if (typeof header !== 'string') return fallback
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header)
  const raw = match?.[1]?.trim()
  if (!raw) return fallback
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

/**
 * 导出对账 CSV。
 *
 * 不能用 `<a href>` 直链：下载接口要求 `Authorization: Bearer`，浏览器直接打开链接只自动带 Cookie，
 * 不带令牌，后端会 401。所以按约定的第 ① 种做法，用带令牌的 axios 实例（responseType=blob）取回
 * 文件，再 createObjectURL 触发下载；错误响应体是 Blob 时拦截器已解析出后端 message 并抛 ApiError。
 *
 * 文件名优先用后端 Content-Disposition 的 settlement-<id>.csv；mock 阶段接口返回 CSV 文本，
 * 按文本落盘并补 UTF-8 BOM（与后端带 BOM 的约定一致，Excel 才不会乱码）。
 */
export async function downloadReconciliationCSV(id: string): Promise<void> {
  const res = await http.get<unknown>(`/settlements/${id}/reconciliation.csv`, {
    responseType: 'blob',
    silent: true,
  })
  const blob =
    res.data instanceof Blob
      ? res.data
      : new Blob(['\uFEFF', String(res.data)], { type: 'text/csv;charset=utf-8' })
  saveBlob(filenameFromDisposition(res.headers?.['content-disposition'], `settlement-${id}.csv`), blob)
}
