import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2, Package, ReceiptText } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { fetchMemberOrders, payGroup, createReturn, fetchOrderReturns, type MemberOrderGroup } from '@/api/mall'
import { useToast } from '@/components/toast'
import { useI18n, type MessageKey } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
import { orderStatusLabel } from '@/lib/status'
import { useMemberToken } from '@/lib/session'
import { Money } from './money'

/**
 * 账户页「我的订单」：父单列表（含子单行）。
 * 待支付单可继续支付：拉起收银台，确认后自动回跳结算页完成状态恢复。
 */
export function OrdersCard({ email }: { email?: string }) {
  const { t, locale } = useI18n()
  const memberToken = useMemberToken()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [page, setPage] = useState(1)
  const [payingId, setPayingId] = useState<string | null>(null)
  const pageSize = 5

  const ordersQuery = useQuery({
    queryKey: ['member-orders', page],
    queryFn: () => fetchMemberOrders(page, pageSize),
    enabled: Boolean(memberToken),
  })

  const groups = ordersQuery.data?.list ?? []
  const totalPages = Math.max(1, Math.ceil((ordersQuery.data?.total ?? 0) / pageSize))

  if (!memberToken) return null

  /** 继续支付：拉起收银台。回跳前按结算页的 sessionStorage 约定暂存上下文，
   *  收银台确认后 /checkout?pay=<groupId> 能恢复出已支付面板。 */
  const continuePay = async (group: MemberOrderGroup) => {
    if (payingId) return
    setPayingId(group.id)
    try {
      const pay = await payGroup(group.id)
      if (!pay.payUrl) {
        toast(t('account.payUnavailable'))
        return
      }
      try {
        sessionStorage.setItem(
          `mall:pay:${group.id}`,
          JSON.stringify({ group, email: email || undefined }),
        )
      } catch {
        // 存储失败不影响跳转；回来后可走订单查询兜底。
      }
      window.location.assign(pay.payUrl)
    } catch (error) {
      setPayingId(null)
      toast(errorMessage(error))
    }
  }

  return (
    <section className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
          <ReceiptText className="h-4 w-4 text-primary" aria-hidden="true" />
          {t('account.ordersTitle')}
        </h2>
        <Link to="/shop" className="text-xs font-medium text-primary hover:underline">
          {t('account.favoritesBrowse')}
        </Link>
      </div>

      {ordersQuery.isLoading ? (
        <div className="mt-5 space-y-3">
          {[0, 1].map((index) => (
            <div key={index} className="h-24 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-border px-4 py-10 text-center">
          <Package className="mx-auto h-6 w-6 text-muted-foreground/60" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-foreground">{t('account.ordersEmpty')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('account.ordersEmptyBody')}</p>
          <Link
            to="/shop"
            className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            {t('account.ordersGoShop')}
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-5 space-y-4">
            {groups.map((group) => {
              const unpaid = group.payStatus !== 'paid'
              const paying = payingId === group.id
              return (
                <div key={group.id} className="rounded-2xl border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs text-muted-foreground">{group.groupNo}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {new Date(group.createdAt).toLocaleString(locale)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        unpaid ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {orderStatusLabel(unpaid ? 'pending' : group.payStatus)}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    {group.orders.map((order) => (
                      <div key={order.id}>
                        {order.items.map((item, index) => (
                          <div
                            key={`${order.id}-${index}`}
                            className="flex items-center justify-between gap-3 text-sm"
                          >
                            <span className="min-w-0 truncate text-foreground">
                              {item.title || t('common.product')}
                              {item.qty && item.qty > 1 ? (
                                <span className="ms-1 text-muted-foreground">× {item.qty}</span>
                              ) : null}
                            </span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">
                              <Money
                                minor={item.totalMinor ?? 0}
                                currency={order.currency}
                                expert={order.currencyExpert}
                              />
                            </span>
                          </div>
                        ))}
                        {RETURNABLE_STATUSES.includes(order.status) ? (
                          <ReturnSection
                            orderId={order.id}
                            totalMinor={order.totalMinor}
                            refundedMinor={order.refundedMinor}
                            currency={order.currency}
                          />
                        ) : null}
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/70 pt-3">
                    <span className="text-xs text-muted-foreground">{t('account.ordersTotal')}</span>
                    <div className="flex items-center gap-3">
                      <Money
                        minor={group.totalMinor}
                        currency={group.currency}
                        expert={group.currencyExpert}
                        className="text-sm font-semibold tabular-nums text-foreground"
                      />
                      {unpaid ? (
                        <button
                          type="button"
                          onClick={() => void continuePay(group)}
                          disabled={paying}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {paying ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : null}
                          {t('account.continuePay')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/orders/lookup?groupNo=${encodeURIComponent(group.groupNo)}&email=${encodeURIComponent(email ?? '')}`,
                            )
                          }
                          className="inline-flex h-9 items-center rounded-full border border-border px-4 text-xs font-medium text-foreground transition hover:border-primary/50 hover:text-primary"
                        >
                          {t('account.ordersDetail')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-center gap-3 text-xs text-muted-foreground">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="inline-flex h-9 items-center rounded-full border border-border px-3 transition hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t('home.prev')}
              </button>
              <span className="tabular-nums">{t('home.page', { page, total: totalPages })}</span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                className="inline-flex h-9 items-center rounded-full border border-border px-3 transition hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t('home.next')}
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}

const RETURNABLE_STATUSES = ['paid', 'shipped', 'completed']

/** 已支付/已发货/已完成订单的退货区：展示退货状态，或展开原因+金额表单提交申请。 */
function ReturnSection({
  orderId,
  totalMinor,
  refundedMinor,
  currency,
}: {
  orderId: string
  totalMinor: number
  refundedMinor: number
  currency: string
}) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [amount, setAmount] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const returnsQuery = useQuery({
    queryKey: ['order-returns', orderId],
    queryFn: () => fetchOrderReturns(orderId),
  })
  const returns = returnsQuery.data ?? []
  const openReturn = returns.find((r) => r.status === 'requested')
  const remaining = Math.max(0, totalMinor - refundedMinor)

  const returnStatusLabel = (status: string): string => {
    const key: Record<string, MessageKey> = {
      requested: 'account.returnRequested',
      approved: 'account.returnApproved',
      rejected: 'account.returnRejected',
      cancelled: 'account.returnCancelled',
    }
    return t((key[status] ?? 'account.returnRequested') as MessageKey)
  }

  const submit = async () => {
    if (submitting) return
    if (!reason.trim()) {
      setFormError(t('account.returnReasonRequired'))
      return
    }
    // 金额留空 = 按剩余可退全额申请（后端 amountMinor=0 语义）；填写时按元换算 minor。
    const amountMinor =
      amount.trim() === '' ? 0 : Math.round((Number(amount) || Number.NaN) * 100)
    if (!Number.isFinite(amountMinor) || amountMinor < 0 || amountMinor > remaining) {
      setFormError(t('account.returnAmountInvalid'))
      return
    }
    setSubmitting(true)
    try {
      await createReturn(orderId, { reason: reason.trim(), amountMinor })
      toast(t('account.returnSubmitted'))
      setOpen(false)
      setReason('')
      setAmount('')
      void returnsQuery.refetch()
    } catch (error) {
      toast(errorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  if (openReturn) {
    return (
      <div className="mt-2 rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
        {t('account.returnStatus')}：
        <span className="font-semibold text-foreground">{returnStatusLabel(openReturn.status)}</span>
        {openReturn.reason ? <span className="ms-2">（{openReturn.reason}）</span> : null}
      </div>
    )
  }

  if (returns.length > 0) {
    // 已有历史退货（全部终态）：本单不再接受新申请
    return (
      <div className="mt-2 rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
        {t('account.returnStatus')}：
        <span className="font-semibold text-foreground">
          {returnStatusLabel(returns[0].status)}
        </span>
      </div>
    )
  }

  return (
    <div className="mt-2">
      {open ? (
        <div className="rounded-xl border border-border bg-background/60 p-3">
          <label className="block text-xs font-medium text-muted-foreground" htmlFor={`return-reason-${orderId}`}>
            {t('account.returnReason')} <span className="text-destructive">*</span>
          </label>
          <textarea
            id={`return-reason-${orderId}`}
            rows={2}
            maxLength={255}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value)
              if (formError) setFormError(null)
            }}
            placeholder={t('account.returnReasonPlaceholder')}
            className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
          <label className="mt-2 block text-xs font-medium text-muted-foreground" htmlFor={`return-amount-${orderId}`}>
            {t('account.returnAmount')}
          </label>
          <div className="mt-1 flex items-center gap-2">
            <input
              id={`return-amount-${orderId}`}
              type="number"
              min={0.01}
              max={(remaining / 100).toFixed(2)}
              step="0.01"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value)
                if (formError) setFormError(null)
              }}
              placeholder={(remaining / 100).toFixed(2)}
              className="h-10 w-36 rounded-lg border border-border bg-card px-3 text-sm tabular-nums text-foreground focus:border-primary focus:outline-none"
            />
            <span className="text-xs text-muted-foreground">
              {t('account.returnMax')}：{(remaining / 100).toFixed(2)} {currency}
            </span>
          </div>
          {formError ? <p className="mt-1.5 text-xs text-destructive">{formError}</p> : null}
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void submit()}
              disabled={submitting}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              {t('account.returnSubmit')}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-9 items-center rounded-full border border-border px-4 text-xs font-medium text-foreground transition hover:border-primary/50"
            >
              {t('account.cancel')}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-1 text-xs text-muted-foreground transition hover:text-primary"
        >
          <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
          {t('account.requestReturn')}
        </button>
      )}
    </div>
  )
}
