import { useState } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  PackageCheck,
  RefreshCw,
  Star,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { LOGI_STAGES, fmt, logiTimeline, pick, productById } from './data'
import { WriteReviewSheet } from './review'
import { logiStepOf, useMall, useZh } from './store'

export function ViewHeader({ title }: { title: string }) {
  const { t } = useTranslation()
  const back = useMall((s) => s.back)
  return (
    <div className="flex shrink-0 items-center gap-1 border-b bg-background p-2">
      <button
        type="button"
        onClick={back}
        aria-label={t('mallMp.common.back')}
        className="grid h-10 w-10 place-items-center rounded-full transition-transform active:scale-90"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      <p className="flex-1 text-center pe-10 text-sm font-bold">{title}</p>
    </div>
  )
}

function statusTextKey(o: { status: 'pendingReceive' | 'done'; reviewed?: boolean }) {
  if (o.status === 'done' && o.reviewed) return 'mallMp.orders.status.reviewed'
  return o.status === 'pendingReceive'
    ? 'mallMp.orders.status.pendingReceive'
    : 'mallMp.orders.status.done'
}

export function OrdersView() {
  const { t } = useTranslation()
  const zh = useZh()
  const orders = useMall((s) => s.orders)
  const openOrderDetail = useMall((s) => s.openOrderDetail)
  const [reviewTarget, setReviewTarget] = useState<{ orderId: string; productId: string } | null>(
    null,
  )

  return (
    <>
      <ViewHeader title={t('mallMp.orders.title')} />
      <div className="mpm-no-scrollbar flex-1 space-y-2 overflow-y-auto overscroll-contain p-3">
        {orders.length === 0 && (
          <p className="py-16 text-center text-xs text-muted-foreground">{t('mallMp.orders.empty')}</p>
        )}
        {orders.map((o) => {
          const first = productById(o.items[0]?.productId ?? '')
          return (
            <div key={o.id} className="space-y-1.5">
              <button
                type="button"
                onClick={() => openOrderDetail(o.id)}
                className="mpm-press-sm block w-full rounded-2xl bg-card p-3 text-start shadow-sm"
              >
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{t('mallMp.orders.no', { id: o.id })}</span>
                  <span
                    className={`font-semibold ${
                      o.status === 'pendingReceive' ? 'text-[var(--mpm-red)]' : 'text-muted-foreground'
                    }`}
                  >
                    {t(statusTextKey(o))}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {o.items.map((it, i) => {
                    const p = productById(it.productId)
                    return (
                      <span
                        key={i}
                        className={`h-12 w-12 shrink-0 rounded-lg bg-gradient-to-br ${p?.gradient ?? 'from-muted to-muted'}`}
                      />
                    )
                  })}
                  <div className="min-w-0 flex-1">
                    {first && <p className="truncate text-xs">{pick(first.name, zh)}</p>}
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {t('mallMp.orders.time', { time: new Date(o.createdAt).toLocaleString() })}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-sm font-bold text-[var(--mpm-red)]">¥{fmt(o.total)}</p>
                    <p className="flex items-center justify-end text-[10px] text-muted-foreground">
                      {t('mallMp.orders.detail')} <ChevronRight className="h-3 w-3" />
                    </p>
                  </div>
                </div>
              </button>

              {/* 已完成订单：评价 / 已评价 */}
              {o.status === 'done' &&
                (o.reviewed ? (
                  <div className="flex justify-end">
                    <span className="flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-[11px] text-muted-foreground">
                      <Check className="h-3 w-3" /> {t('mallMp.orders.status.reviewed')}
                    </span>
                  </div>
                ) : (
                  o.items[0] && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setReviewTarget({ orderId: o.id, productId: o.items[0].productId })
                        }
                        className="mpm-press-sm flex min-h-[36px] items-center gap-1 rounded-full border-2 border-[var(--mpm-red)] px-4 text-xs font-semibold text-[var(--mpm-red)]"
                      >
                        <Star className="h-3.5 w-3.5" /> {t('mallMp.orders.review')}
                      </button>
                    </div>
                  )
                ))}
            </div>
          )
        })}
      </div>

      {reviewTarget && (
        <WriteReviewSheet
          orderId={reviewTarget.orderId}
          productId={reviewTarget.productId}
          onClose={() => setReviewTarget(null)}
        />
      )}
    </>
  )
}

/** 横向物流步骤条：当前节点高亮 + 脉冲动画 */
function LogiStepBar({ step, zh }: { step: number; zh: boolean }) {
  return (
    <div className="flex items-start">
      {LOGI_STAGES.map((s, i) => {
        const done = i < step
        const cur = i === step
        return (
          <div key={s.key} className="flex min-w-0 flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              <span
                className={`h-0.5 flex-1 ${i === 0 ? 'bg-transparent' : i <= step ? 'bg-[var(--mpm-red)]' : 'bg-border'}`}
              />
              <span
                className={`grid h-4 w-4 shrink-0 place-items-center rounded-full ${
                  i <= step ? 'bg-[var(--mpm-red)]' : 'bg-border'
                } ${cur ? 'mpm-pulse-ring' : ''}`}
              >
                {done && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
                {cur && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
              </span>
              <span
                className={`h-0.5 flex-1 ${i === LOGI_STAGES.length - 1 ? 'bg-transparent' : i < step ? 'bg-[var(--mpm-red)]' : 'bg-border'}`}
              />
            </div>
            <span
              className={`mt-1 max-w-full truncate text-[9px] ${
                i <= step ? 'font-semibold text-[var(--mpm-red)]' : 'text-muted-foreground'
              }`}
            >
              {pick(s.title, zh)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export function OrderDetailView() {
  const { t } = useTranslation()
  const zh = useZh()
  const id = useMall((s) => s.orderDetailId)
  const order = useMall((s) => s.orders.find((o) => o.id === s.orderDetailId))
  const logiSteps = useMall((s) => s.logiSteps)
  const confirmReceive = useMall((s) => s.confirmReceive)
  const advanceLogi = useMall((s) => s.advanceLogi)
  const [showLogi, setShowLogi] = useState(false)
  const [reviewing, setReviewing] = useState(false)

  if (!order || order.id !== id) {
    return (
      <>
        <ViewHeader title={t('mallMp.orders.detailTitle')} />
        <p className="py-16 text-center text-xs text-muted-foreground">{t('mallMp.orders.empty')}</p>
      </>
    )
  }

  const step = logiStepOf(order, logiSteps)
  const track = logiTimeline(order, step)
  const firstProductId = order.items[0]?.productId ?? ''

  const copyNo = async () => {
    try {
      await navigator.clipboard.writeText(order.logiNo ?? '')
      toast.success(t('mallMp.logi.copied'))
    } catch {
      toast.info(t('mallMp.logi.copyFail'))
    }
  }

  const onRefreshLogi = () => {
    const ok = advanceLogi(order.id)
    if (ok) toast.success(t('mallMp.logi.refreshed'))
    else toast.info(t('mallMp.logi.arrived'))
  }

  return (
    <>
      <ViewHeader title={t('mallMp.orders.detailTitle')} />
      <div className="mpm-no-scrollbar flex-1 space-y-3 overflow-y-auto overscroll-contain p-3">
        <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] p-4 text-white shadow">
          <div>
            <p className="text-base font-bold">{t(statusTextKey(order))}</p>
            <p className="mt-1 text-[11px] opacity-90">{t('mallMp.orders.no', { id: order.id })}</p>
          </div>
          <PackageCheck className="h-8 w-8 opacity-80" />
        </div>

        {/* 物流信息：单号复制 / 刷新推进 / 步骤条 + 轨迹时间线 */}
        <div className="rounded-2xl bg-card p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold">{t('mallMp.logi.title')}</p>
            {order.status === 'pendingReceive' && (
              <button
                type="button"
                onClick={onRefreshLogi}
                className="mpm-press-sm flex min-h-[32px] items-center gap-1 rounded-full border border-[var(--mpm-red)]/50 px-3 text-[11px] text-[var(--mpm-red)]"
              >
                <RefreshCw className="h-3 w-3" /> {t('mallMp.logi.refresh')}
              </button>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p>
                <span className="text-muted-foreground">{t('mallMp.logi.company')} </span>
                {order.logiCompany ?? '星速物流'}
              </p>
              <p className="mt-0.5 truncate">
                <span className="text-muted-foreground">{t('mallMp.logi.noLabel')} </span>
                <span className="tabular-nums">{order.logiNo ?? '-'}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={copyNo}
              className="mpm-press-sm flex min-h-[32px] shrink-0 items-center gap-1 rounded-full border px-2.5 text-[10px] text-muted-foreground"
            >
              <Copy className="h-3 w-3" /> {t('mallMp.logi.copy')}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowLogi((v) => !v)}
            className="flex min-h-[36px] w-full items-center justify-center gap-1 text-[11px] text-[var(--mpm-red)]"
          >
            {t('mallMp.logi.view')}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showLogi ? 'rotate-180' : ''}`} />
          </button>
          {showLogi && (
            <div className="border-t pt-3">
              <LogiStepBar step={step} zh={zh} />
              <div className="mt-4">
                {track.map((node, idx) => (
                  <div key={node.stage.key} className="flex gap-2.5">
                    <div className="flex flex-col items-center">
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                          idx === 0
                            ? 'bg-[var(--mpm-red)] mpm-pulse-ring'
                            : idx === track.length - 1
                              ? 'bg-border'
                              : 'bg-[var(--mpm-red)]/60'
                        }`}
                      />
                      {idx < track.length - 1 && <span className="w-px flex-1 bg-border" />}
                    </div>
                    <div className={idx < track.length - 1 ? 'pb-3' : ''}>
                      <p
                        className={`text-xs font-semibold ${
                          idx === 0 ? 'text-[var(--mpm-red)]' : 'text-foreground'
                        }`}
                      >
                        {pick(node.stage.title, zh)}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                        {pick(node.stage.desc, zh)}
                      </p>
                      <p className="text-[10px] text-muted-foreground/70 tabular-nums">
                        {new Date(node.time).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-card p-3 text-xs shadow-sm">
          <p className="text-muted-foreground">{t('mallMp.orders.address')}</p>
          <p className="mt-1 leading-4">{order.addressText}</p>
        </div>

        <div className="space-y-2 rounded-2xl bg-card p-3 shadow-sm">
          {order.items.map((it, i) => {
            const p = productById(it.productId)
            const sku = p?.skus.find((s) => s.id === it.skuId)
            return (
              <div key={i} className="flex items-center gap-2">
                <span className={`h-12 w-12 shrink-0 rounded-lg bg-gradient-to-br ${p?.gradient ?? 'from-muted to-muted'}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs">{p ? pick(p.name, zh) : it.productId}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {sku ? pick(sku.label, zh) : it.skuId} × {it.qty}
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums">¥{fmt(it.price * it.qty)}</span>
              </div>
            )
          })}
          <div className="space-y-1 border-t pt-2 text-xs">
            <p className="flex justify-between">
              <span className="text-muted-foreground">{t('mallMp.settle.couponCut')}</span>
              <span className="tabular-nums text-[var(--mpm-red)]">-¥{fmt(order.couponAmount)}</span>
            </p>
            <p className="flex justify-between text-sm font-bold">
              <span>{t('mallMp.cart.total')}</span>
              <span className="text-[var(--mpm-red)]">¥{fmt(order.total)}</span>
            </p>
          </div>
        </div>

        {order.status === 'done' && !order.reviewed && firstProductId && (
          <button
            type="button"
            onClick={() => setReviewing(true)}
            className="mpm-press flex h-11 w-full items-center justify-center gap-1.5 rounded-full border-2 border-[var(--mpm-red)] text-sm font-bold text-[var(--mpm-red)]"
          >
            <Star className="h-4 w-4" />
            {t('mallMp.orders.review')}
          </button>
        )}

        {order.status === 'pendingReceive' && (
          <button
            type="button"
            onClick={() => {
              confirmReceive(order.id)
              toast.success(t('mallMp.orders.receiveToast'))
            }}
            className="mpm-press h-11 w-full rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] text-sm font-bold text-white shadow"
          >
            {t('mallMp.orders.confirmReceive')}
          </button>
        )}
      </div>

      {reviewing && firstProductId && (
        <WriteReviewSheet
          orderId={order.id}
          productId={firstProductId}
          onClose={() => setReviewing(false)}
        />
      )}
    </>
  )
}
