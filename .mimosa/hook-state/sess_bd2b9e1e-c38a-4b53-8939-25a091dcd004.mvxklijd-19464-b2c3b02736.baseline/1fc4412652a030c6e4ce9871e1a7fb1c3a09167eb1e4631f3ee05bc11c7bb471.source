import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { usePermission } from '@/framework/auth/usePermission'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { Checkbox } from '@/framework/ui/checkbox'
import { Input } from '@/framework/ui/input'
import { Label } from '@/framework/ui/label'
import { Textarea } from '@/framework/ui/textarea'
import { ShipmentTracking } from './ShipmentTracking'
import {
  downloadShipmentLabel,
  PopupBlockedError,
  useOrder,
  useRefundList,
  useRefundOrder,
  useShipmentList,
  useShipOrder,
  useUpdateShipmentStatus,
  type Refund,
  type Shipment,
  type ShipmentTargetStatus,
} from './api'

export interface OrderDetailDialogProps {
  /** null 表示关闭。 */
  orderId: string | null
  onOpenChange: (open: boolean) => void
}

const REFUND_FORM_ID = 'trade-refund-form'

function formatMoney(minor: number, currency: string, expert: number) {
  const value = minor / 10 ** expert
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value)
  } catch {
    return `${value.toFixed(expert)} ${currency}`
  }
}

function newIdemKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `refund-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/** pending / cancelled / refunded 不允许退款；已全额退完也不允许。 */
function blockedReasonKey(status: string) {
  if (status === 'pending') return 'trade.refund.blockedPending'
  if (status === 'cancelled') return 'trade.refund.blockedCancelled'
  if (status === 'refunded') return 'trade.refund.blockedRefunded'
  return null
}

export function OrderDetailDialog({ orderId, onOpenChange }: OrderDetailDialogProps) {
  const { t } = useTranslation()
  const open = !!orderId
  const { has } = usePermission()
  const canViewShipments = has('fulfillment:list')
  const detail = useOrder(open ? orderId : null)
  const refundList = useRefundList(open ? orderId : null)
  const refund = useRefundOrder()
  const shipmentList = useShipmentList(open && canViewShipments ? orderId : null)
  const ship = useShipOrder()
  const deliver = useUpdateShipmentStatus()
  const order = detail.data

  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  // 默认不回补库存：误勾会让未退回的货长出库存。
  const [restock, setRestock] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [carrier, setCarrier] = useState('')
  const [trackingNo, setTrackingNo] = useState('')
  const [shipError, setShipError] = useState<string | null>(null)
  // 正在打开面单的发货单 id：只禁用被点击的那一条，其余仍可操作
  const [labelId, setLabelId] = useState<string | null>(null)
  // 同一次退款的网络重试必须复用幂等键，成功后换新键。
  const idemRef = useRef(newIdemKey())

  useEffect(() => {
    setAmount('')
    setReason('')
    setRestock(false)
    setError(null)
    setCarrier('')
    setTrackingNo('')
    setShipError(null)
    setLabelId(null)
    idemRef.current = newIdemKey()
  }, [orderId])

  if (!order) {
    return (
      <ResponsiveDialog
        open={open}
        onOpenChange={onOpenChange}
        title={t('trade.detail.title')}
        footer={
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
        }
      >
        {detail.isLoading ? (
          <p className="py-6 text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : (
          <p className="py-6 text-sm text-destructive" role="alert">
            {t('trade.detail.loadFailed')}
          </p>
        )}
      </ResponsiveDialog>
    )
  }

  const currency = order.currency || 'USD'
  const expert = order.currencyExpert ?? 2
  const money = (minor: number) => formatMoney(minor, currency, expert)
  const statusText = t(`trade.status.${order.status}`, { defaultValue: order.status })
  const remaining = Math.max(0, order.totalMinor - (order.refundedMinor ?? 0))
  const blockedKey = blockedReasonKey(order.status)
  const blocked = !!blockedKey || remaining <= 0
  const blockedText = blockedKey ? t(blockedKey) : t('trade.refund.blockedNothingLeft')
  const refunds: Refund[] = refundList.data ?? order.refunds ?? []
  const shipments = shipmentList.data ?? []
  const canShip =
    order.status === 'paid' && !shipmentList.isLoading && !shipmentList.isError && shipments.length === 0
  // 已发货 / 已完成订单勾选回补时，需要提醒先确认货已退回。
  const restockNeedsReturn = restock && (order.status === 'shipped' || order.status === 'completed')

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (blocked || refund.isPending) return
    const raw = amount.trim()
    let amountMinor = 0
    if (raw) {
      if (!/^\d+(\.\d+)?$/.test(raw)) {
        setError(t('trade.refund.amountInvalid'))
        return
      }
      amountMinor = Math.round(Number(raw) * 10 ** expert)
      if (!Number.isFinite(amountMinor) || amountMinor <= 0) {
        setError(t('trade.refund.amountInvalid'))
        return
      }
      if (amountMinor > remaining) {
        setError(t('trade.refund.exceeds', { amount: money(remaining) }))
        return
      }
    }
    setError(null)
    try {
      await refund.mutateAsync({
        id: order.id,
        amountMinor,
        reason: reason.trim(),
        idemKey: idemRef.current,
        restock,
      })
      toast.success(t('trade.refund.success'))
      setAmount('')
      setReason('')
      setRestock(false)
      idemRef.current = newIdemKey()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('trade.refund.failed'))
    }
  }

  const onSubmitShipment = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!canShip || ship.isPending) return
    const carrierValue = carrier.trim()
    const trackingValue = trackingNo.trim()
    if (!carrierValue) {
      setShipError(t('fulfillment.shipment.carrierRequired'))
      return
    }
    if (!trackingValue) {
      setShipError(t('fulfillment.shipment.trackingRequired'))
      return
    }
    setShipError(null)
    try {
      await ship.mutateAsync({ id: order.id, carrier: carrierValue, trackingNo: trackingValue })
      toast.success(t('fulfillment.shipment.success'))
      setCarrier('')
      setTrackingNo('')
    } catch (err) {
      setShipError(err instanceof Error ? err.message : t('fulfillment.shipment.failed'))
    }
  }

  const advanceShipment = async (id: string, status: ShipmentTargetStatus) => {
    try {
      await deliver.mutateAsync({ id, status })
      toast.success(
        status === 'delivered'
          ? t('fulfillment.shipment.deliveredSuccess')
          : t('fulfillment.shipment.inTransitSuccess'),
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('fulfillment.shipment.failed'))
    }
  }

  const printLabel = async (shipment: Shipment) => {
    if (labelId) return
    setLabelId(shipment.id)
    try {
      await downloadShipmentLabel(shipment.id, {
        carrier: shipment.carrier,
        trackingNo: shipment.trackingNo,
      })
    } catch (err) {
      if (err instanceof PopupBlockedError) {
        toast.error(t('trade.shipment.popupBlocked'))
      } else {
        toast.error(
          err instanceof Error && err.message ? err.message : t('trade.shipment.printFailed'),
        )
      }
    } finally {
      setLabelId(null)
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('trade.detail.title')}
      description={order.orderNo}
      size="lg"
      footer={
        <>
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
          <Button
            type="submit"
            form={REFUND_FORM_ID}
            className="h-11 md:h-9"
            disabled={blocked || refund.isPending}
          >
            {t('trade.refund.submit')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{statusText}</Badge>
            <span className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleString()}</span>
          </div>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">{t('trade.detail.total')}</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">{money(order.totalMinor)}</dd>
            </div>
            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">{t('trade.detail.refunded')}</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">{money(order.refundedMinor ?? 0)}</dd>
            </div>
            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">{t('trade.detail.remaining')}</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">{money(remaining)}</dd>
            </div>
          </dl>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold text-foreground">{t('trade.detail.items')}</h3>
          {order.items?.length ? (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {order.items.map((item, index) => (
                <li key={`${item.skuId}-${index}`} className="flex flex-wrap items-start gap-2 p-3">
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="break-words text-sm font-medium text-foreground">{item.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t('trade.detail.qtyLine', { qty: item.qty, unit: money(item.unitMinor) })}
                    </p>
                  </div>
                  <p className="ms-auto text-sm font-medium tabular-nums text-foreground">{money(item.totalMinor)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t('trade.detail.noItems')}</p>
          )}
        </section>

        {canViewShipments ? (
          <section className="rounded-lg border border-border p-3">
            <h3 className="text-sm font-semibold text-foreground">{t('fulfillment.shipment.title')}</h3>
            {shipmentList.isLoading ? (
              <p className="mt-2 text-sm text-muted-foreground">{t('common.loading')}</p>
            ) : shipments.length ? (
              <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                {shipments.map((item) => (
                  <li key={item.id} className="flex flex-col gap-1 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{item.carrier}</span>
                      <Badge
                        variant={
                          item.status === 'delivered' ? 'success' : item.status === 'in_transit' ? 'info' : 'secondary'
                        }
                      >
                        {t(`fulfillment.shipmentStatus.${item.status}`, { defaultValue: item.status })}
                      </Badge>
                      <span className="ms-auto text-xs text-muted-foreground">
                        {item.shippedAt ? new Date(item.shippedAt).toLocaleString() : ''}
                      </span>
                    </div>
                    <p className="break-all text-xs text-muted-foreground">
                      {t('fulfillment.shipment.trackingLine', { trackingNo: item.trackingNo })}
                    </p>
                    <div className="mt-1 flex flex-wrap justify-end gap-2">
                      <Can perm="fulfillment:list">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-11 md:h-9"
                          aria-label={t('trade.shipment.printLabel')}
                          disabled={labelId === item.id}
                          onClick={() => void printLabel(item)}
                        >
                          {t('trade.shipment.printLabel')}
                        </Button>
                      </Can>
                      {item.status === 'created' || item.status === 'in_transit' ? (
                        <Can perm="fulfillment:edit">
                          {item.status === 'created' ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-11 md:h-9"
                              disabled={deliver.isPending}
                              onClick={() => advanceShipment(item.id, 'in_transit')}
                            >
                              {t('fulfillment.shipment.markInTransit')}
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-11 md:h-9"
                              disabled={deliver.isPending}
                              onClick={() => advanceShipment(item.id, 'delivered')}
                            >
                              {t('fulfillment.shipment.markDelivered')}
                            </Button>
                          )}
                        </Can>
                      ) : null}
                    </div>
                    <ShipmentTracking shipmentId={item.id} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">{t('fulfillment.shipment.empty')}</p>
            )}
            {canShip ? (
              <Can perm="fulfillment:edit">
                <form onSubmit={onSubmitShipment} className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
                  <h4 className="text-sm font-medium text-foreground">{t('fulfillment.shipment.formTitle')}</h4>
                  <div>
                    <Label htmlFor="trade-shipment-carrier">{t('fulfillment.shipment.carrier')}</Label>
                    <Input
                      id="trade-shipment-carrier"
                      className="mt-1.5 h-11 md:h-9"
                      autoComplete="off"
                      maxLength={64}
                      value={carrier}
                      disabled={ship.isPending}
                      placeholder={t('fulfillment.shipment.carrier')}
                      onChange={(e) => {
                        setCarrier(e.target.value)
                        if (shipError) setShipError(null)
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="trade-shipment-tracking">{t('fulfillment.shipment.trackingNo')}</Label>
                    <Input
                      id="trade-shipment-tracking"
                      className="mt-1.5 h-11 md:h-9"
                      autoComplete="off"
                      maxLength={64}
                      value={trackingNo}
                      disabled={ship.isPending}
                      placeholder={t('fulfillment.shipment.trackingNo')}
                      aria-invalid={!!shipError}
                      onChange={(e) => {
                        setTrackingNo(e.target.value)
                        if (shipError) setShipError(null)
                      }}
                    />
                    {shipError ? (
                      <p className="mt-1 text-xs text-destructive" role="alert">
                        {shipError}
                      </p>
                    ) : null}
                  </div>
                  <Button type="submit" className="h-11 md:h-9 md:self-start" disabled={ship.isPending}>
                    {t('fulfillment.shipment.submit')}
                  </Button>
                </form>
              </Can>
            ) : null}
          </section>
        ) : null}

        <section>
          <h3 className="mb-2 text-sm font-semibold text-foreground">{t('trade.detail.refunds')}</h3>
          {refunds.length ? (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {refunds.map((item) => (
                <li key={item.id} className="flex flex-col gap-1 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium tabular-nums text-foreground">{money(item.amountMinor)}</span>
                    {item.restocked ? (
                      <Badge variant="success">{t('trade.refund.restocked')}</Badge>
                    ) : null}
                    <span className="ms-auto text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</span>
                  </div>
                  {item.reason ? <p className="break-words text-xs text-muted-foreground">{item.reason}</p> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t('trade.detail.noRefunds')}</p>
          )}
        </section>

        <section className="rounded-lg border border-border p-3">
          <h3 className="text-sm font-semibold text-foreground">{t('trade.refund.title')}</h3>
          {blocked ? (
            <p
              role="status"
              className="mt-2 rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
            >
              {blockedText}
            </p>
          ) : null}
          <form id={REFUND_FORM_ID} onSubmit={onSubmit} className="mt-3 flex flex-col gap-3">
            <div>
              <Label htmlFor="trade-refund-amount">{t('trade.refund.amount')}</Label>
              <Input
                id="trade-refund-amount"
                className="mt-1.5 h-11 md:h-9"
                inputMode="decimal"
                autoComplete="off"
                value={amount}
                disabled={blocked || refund.isPending}
                placeholder={t('trade.refund.amountPlaceholder')}
                aria-describedby="trade-refund-amount-hint"
                aria-invalid={!!error}
                onChange={(e) => {
                  setAmount(e.target.value)
                  if (error) setError(null)
                }}
              />
              <p id="trade-refund-amount-hint" className="mt-1 text-xs text-muted-foreground">
                {t('trade.refund.amountHint', { amount: money(remaining) })}
              </p>
              {error ? (
                <p className="mt-1 text-xs text-destructive" role="alert">
                  {error}
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="trade-refund-reason">{t('trade.refund.reason')}</Label>
              <Textarea
                id="trade-refund-reason"
                className="mt-1.5"
                rows={3}
                maxLength={255}
                value={reason}
                disabled={blocked || refund.isPending}
                placeholder={t('trade.refund.reasonPlaceholder')}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="trade-refund-restock"
                className={`flex min-h-11 flex-wrap items-center gap-3 rounded-md border px-3 py-2.5 transition-colors ${
                  restock ? 'border-primary/40 bg-primary/5' : 'border-border'
                } ${blocked || refund.isPending ? 'cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <Checkbox
                  id="trade-refund-restock"
                  checked={restock}
                  disabled={blocked || refund.isPending}
                  aria-describedby="trade-refund-restock-hint"
                  onCheckedChange={(checked) => setRestock(checked === true)}
                />
                <span
                  className={`min-w-0 text-sm ${
                    blocked || refund.isPending ? 'text-muted-foreground' : 'text-foreground'
                  }`}
                >
                  {t('trade.refund.restock')}
                </span>
              </label>
              <p
                id="trade-refund-restock-hint"
                className={`mt-1 text-xs ${restockNeedsReturn ? 'text-warning' : 'text-muted-foreground'}`}
              >
                {t('trade.refund.restockHint')}
              </p>
            </div>
          </form>
        </section>
      </div>
    </ResponsiveDialog>
  )
}
