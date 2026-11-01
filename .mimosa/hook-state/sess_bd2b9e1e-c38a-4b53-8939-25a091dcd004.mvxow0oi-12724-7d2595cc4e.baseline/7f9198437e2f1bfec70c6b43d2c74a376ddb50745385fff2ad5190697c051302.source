// 客服 IM（模拟）：气泡对话 + 关键词机器人自动回复，会话仅存内存不入库
import { useEffect, useRef, useState } from 'react'
import type { TFunction } from 'i18next'
import { ArrowLeft, Send, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { COUPONS, LOGI_STAGES, pick } from './data'
import { logiStepOf, useMall, useZh, type ImMsg } from './store'

/** 根据关键词规则生成机器人回复（i18n 由调用方保证） */
function buildReply(input: string, zh: boolean, t: TFunction): string {
  const s = useMall.getState()
  const has = (re: RegExp) => re.test(input)

  if (has(/物流|快递|发货|到货|配送|到哪|track|deliver|shipping|parcel/i)) {
    const o = s.orders[0]
    if (!o) return t('mallMp.im.replyNoOrder')
    const step = logiStepOf(o, s.logiSteps)
    const stage = LOGI_STAGES[Math.min(step, LOGI_STAGES.length - 1)]
    return t('mallMp.im.replyLogi', {
      status: pick(stage.title, zh),
      company: o.logiCompany ?? '星速物流',
      no: o.logiNo ?? '-',
    })
  }
  if (has(/优惠|券|折扣|活动|便宜|coupon|discount|promo/i)) {
    const defs = COUPONS.filter((c) => s.claimedCoupons.includes(c.id))
    if (defs.length === 0) return t('mallMp.im.replyNoCoupon')
    return t('mallMp.im.replyCoupon', {
      list: defs.map((c) => pick(c.title, zh)).join(zh ? '、' : ', '),
    })
  }
  if (has(/退|换|售后|坏|refund|return|exchange|after-?sales/i)) {
    return t('mallMp.im.replyReturn')
  }
  return t('mallMp.im.replyFallback')
}

function Bubble({ msg }: { msg: ImMsg }) {
  const { t } = useTranslation()
  const zh = useZh()
  const isMe = msg.from === 'me'
  const text = msg.text.trim() === '' ? t('mallMp.im.welcome') : msg.text
  return (
    <div className={`mpm-bubble-in flex items-end gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
      {!isMe && (
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white"
          style={{ background: 'linear-gradient(135deg, var(--mpm-red), var(--mpm-orange))' }}
          aria-hidden
        >
          <Star className="h-4 w-4 fill-white" />
        </span>
      )}
      <div
        className={`max-w-[76%] rounded-2xl px-3 py-2 text-xs leading-5 shadow-sm ${
          isMe
            ? 'rounded-ee-sm bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] text-white'
            : 'rounded-es-sm bg-muted text-foreground'
        }`}
      >
        {text}
      </div>
      <span className="shrink-0 text-[9px] text-muted-foreground/70">
        {new Date(msg.time).toLocaleTimeString(zh ? 'zh-CN' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
      </span>
    </div>
  )
}

export function ServiceIm() {
  const { t } = useTranslation()
  const zh = useZh()
  const closeIm = useMall((s) => s.closeIm)
  const msgs = useMall((s) => s.imMsgs)
  const typing = useMall((s) => s.imTyping)
  const sendIm = useMall((s) => s.sendIm)
  const [text, setText] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [msgs.length, typing])

  const send = (raw?: string) => {
    const val = (raw ?? text).trim()
    if (!val) return
    sendIm(val, buildReply(val, zh, t))
    setText('')
  }

  const quickTags = [
    { key: 'tagLogi', text: t('mallMp.im.tagLogi') },
    { key: 'tagReturn', text: t('mallMp.im.tagReturn') },
    { key: 'tagCoupon', text: t('mallMp.im.tagCoupon') },
  ]

  return (
    <div className="mpm-im-enter absolute inset-0 z-40 flex flex-col bg-background">
      {/* 顶部客服信息 */}
      <div className="flex shrink-0 items-center gap-2 bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] p-2 text-white">
        <button
          type="button"
          onClick={closeIm}
          aria-label={t('mallMp.common.back')}
          className="grid h-10 w-10 place-items-center rounded-full transition-transform active:scale-90"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/40 bg-white/20"
          aria-hidden
        >
          <Star className="h-4 w-4 fill-white" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-sm font-bold">
            {t('mallMp.im.title')}
            <span className="relative flex h-2 w-2">
              <span className="mpm-pulse-ring absolute inline-flex h-2 w-2 rounded-full bg-emerald-300" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
          </p>
          <p className="text-[10px] opacity-90">{t('mallMp.im.online')}</p>
        </div>
      </div>

      {/* 消息列表 */}
      <div ref={listRef} className="mpm-no-scrollbar flex-1 space-y-3 overflow-y-auto overscroll-contain p-3">
        {msgs.map((m) => (
          <Bubble key={m.id} msg={m} />
        ))}
        {typing && (
          <div className="mpm-bubble-in flex items-end gap-2">
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white"
              style={{ background: 'linear-gradient(135deg, var(--mpm-red), var(--mpm-orange))' }}
              aria-hidden
            >
              <Star className="h-4 w-4 fill-white" />
            </span>
            <div className="flex items-center gap-1 rounded-2xl rounded-es-sm bg-muted px-3 py-2.5" aria-label={t('mallMp.im.typing')}>
              <span className="mpm-dot-jump h-1.5 w-1.5 rounded-full bg-muted-foreground" />
              <span className="mpm-dot-jump h-1.5 w-1.5 rounded-full bg-muted-foreground" />
              <span className="mpm-dot-jump h-1.5 w-1.5 rounded-full bg-muted-foreground" />
            </div>
          </div>
        )}
        <p className="pt-1 text-center text-[9px] text-muted-foreground/60">{t('mallMp.im.demoTip')}</p>
      </div>

      {/* 快捷标签 + 输入区 */}
      <div className="shrink-0 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mb-2 flex gap-2">
          {quickTags.map((q) => (
            <button
              key={q.key}
              type="button"
              onClick={() => send(q.text)}
              className="mpm-press-sm min-h-[36px] rounded-full border border-[var(--mpm-red)]/40 bg-[var(--mpm-red)]/5 px-3 text-[11px] text-[var(--mpm-red)]"
            >
              {q.text}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') send()
            }}
            placeholder={t('mallMp.im.placeholder')}
            className="h-11 min-w-0 flex-1 rounded-full border bg-background px-4 text-xs outline-none placeholder:text-muted-foreground/60 focus:border-[var(--mpm-red)]"
          />
          <button
            type="button"
            onClick={() => send()}
            className="mpm-press grid h-11 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] text-white shadow"
            aria-label={t('mallMp.im.send')}
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
