import { useEffect, useRef, useState } from 'react'
import { FileText, ImagePlus, MessageSquare, Send, Ticket, X } from 'lucide-react'

import { useI18n } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  clearTicketNo,
  createSupportTicket,
  fetchSupportThread,
  fetchTicketThread,
  loadStoredTicketNo,
  openSupportConversation,
  openSupportStream,
  reopenSupportConversation,
  sendSupportMessage,
  sendTicketReply,
  uploadSupportAttachment,
  type SupportMessage,
  type SupportTicketThread,
} from '@/api/im'

const POLL_MS = 3000
const TICKET_POLL_MS = 5000

/**
 * 浮动客服窗：自包含组件，挂全局布局。含「聊天 / 工单」两个页签——
 * 聊天走 IM 插件的访客 SSE 流（断流降级轮询）；工单走 ticket 插件的公开接口，
 * 会话号与工单号都持久化在本地，刷新后不丢。
 */
export function SupportChat() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'chat' | 'ticket'>('chat')

  return (
    <div className="fixed bottom-28 end-4 z-50 flex flex-col items-end gap-2 md:bottom-4 print:hidden">
      {open ? (
        <div className="flex h-96 w-80 flex-col overflow-hidden rounded-xl border bg-card shadow-lg">
          <div className="flex items-center gap-2 border-b px-3 py-2">
            <button
              type="button"
              className={cn('flex items-center gap-1 rounded px-2 py-1 text-sm', tab === 'chat' ? 'bg-accent font-medium' : 'text-muted-foreground')}
              onClick={() => setTab('chat')}
            >
              <MessageSquare className="size-3.5" aria-hidden="true" />
              {t('support.chat')}
            </button>
            <button
              type="button"
              className={cn('flex items-center gap-1 rounded px-2 py-1 text-sm', tab === 'ticket' ? 'bg-accent font-medium' : 'text-muted-foreground')}
              onClick={() => setTab('ticket')}
            >
              <Ticket className="size-3.5" aria-hidden="true" />
              {t('support.ticketTab')}
            </button>
            <span className="flex-1" />
            <button
              type="button"
              aria-label={t('support.closePanel')}
              className="rounded p-1 text-muted-foreground hover:bg-accent"
              onClick={() => setOpen(false)}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          {tab === 'chat' ? <ChatPane visible={open} /> : <TicketPane visible={open} />}
        </div>
      ) : null}
      <button
        type="button"
        aria-label={open ? t('support.closePanel') : t('support.open')}
        onClick={() => setOpen((v) => !v)}
        className="rounded-full bg-primary p-3 text-primary-foreground shadow-lg hover:opacity-90"
      >
        {open ? <X className="size-5" aria-hidden="true" /> : <MessageSquare className="size-5" aria-hidden="true" />}
      </button>
    </div>
  )
}

function ChatPane({ visible }: { visible: boolean }) {
  const { t } = useI18n()
  const [convNo, setConvNo] = useState<string | null>(null)
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [status, setStatus] = useState<'open' | 'closed'>('open')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)

  // 打开面板：取回（或创建）会话并全量拉一次消息。
  useEffect(() => {
    if (!visible) return
    let cancelled = false
    openSupportConversation()
      .then(async (c) => {
        if (cancelled) return
        setConvNo(c.convNo)
        const thread = await fetchSupportThread(c.convNo)
        if (cancelled) return
        setStatus(thread.conversation.status === 'closed' ? 'closed' : 'open')
        setMessages(thread.messages)
      })
      .catch((e) => !cancelled && setError(errorMessage(e)))
    return () => {
      cancelled = true
    }
  }, [visible])

  // SSE 实时推送；断流降级为 3s 轮询。
  useEffect(() => {
    if (!visible || !convNo) return
    let poll: number | null = null
    const refresh = () => {
      fetchSupportThread(convNo)
        .then((thread) => {
          setStatus(thread.conversation.status === 'closed' ? 'closed' : 'open')
          setMessages(thread.messages)
        })
        .catch(() => {})
    }
    const close = openSupportStream(convNo, refresh, () => {
      if (poll == null) poll = window.setInterval(refresh, POLL_MS)
    })
    return () => {
      close()
      if (poll != null) window.clearInterval(poll)
    }
  }, [visible, convNo])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length, visible])

  const submit = async () => {
    const content = draft.trim()
    if (!content || !convNo || sending || status === 'closed') return
    setSending(true)
    setError(null)
    try {
      const m = await sendSupportMessage(convNo, content)
      setMessages((cur) => [...cur, m])
      setDraft('')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSending(false)
    }
  }

  const attach = async (file: File | undefined) => {
    if (!file || !convNo || uploading || status === 'closed') return
    setUploading(true)
    setError(null)
    try {
      const uploaded = await uploadSupportAttachment(convNo, file)
      const content = uploaded.kind === 'image'
        ? `!img ${uploaded.url}`
        : `!file ${uploaded.url}|${encodeURIComponent(uploaded.name)}`
      const m = await sendSupportMessage(convNo, content)
      setMessages((cur) => [...cur, m])
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const reopen = async () => {
    if (!convNo) return
    try {
      const c = await reopenSupportConversation(convNo)
      setStatus(c.status === 'closed' ? 'closed' : 'open')
      setError(null)
      const thread = await fetchSupportThread(convNo)
      setMessages(thread.messages)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {messages.map((m) => {
          const imageUrl = m.content.startsWith('!img ') ? m.content.slice(5).trim() : ''
          const filePayload = m.content.startsWith('!file ') ? m.content.slice(6).trim() : ''
          const [fileUrl, encodedName = ''] = filePayload.split('|')
          let fileName = ''
          try {
            fileName = encodedName ? decodeURIComponent(encodedName) : ''
          } catch {
            fileName = ''
          }
          return (
            <div key={m.seq} className={cn('flex', m.senderType === 'visitor' ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[80%] rounded-lg px-2.5 py-1.5 text-sm',
                  m.senderType === 'visitor' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
                )}
              >
                {imageUrl ? (
                  <a href={imageUrl} target="_blank" rel="noreferrer">
                    <img src={imageUrl} alt={t('support.image')} className="max-h-48 rounded-md object-contain" />
                  </a>
                ) : fileUrl ? (
                  <a href={fileUrl} download={fileName || undefined} className="flex items-center gap-2 underline underline-offset-2">
                    <FileText className="size-4 shrink-0" aria-hidden="true" />
                    <span className="break-all">{fileName || t('support.file')}</span>
                  </a>
                ) : (
                  <div className="whitespace-pre-wrap break-words">{m.content}</div>
                )}
              </div>
            </div>
          )
        })}
        {messages.length === 0 && !error ? (
          <p className="pt-4 text-center text-xs text-muted-foreground">{t('support.welcome')}</p>
        ) : null}
        {error ? <p className="text-center text-xs text-destructive">{error}</p> : null}
        {status === 'closed' ? (
          <div className="border-t pt-3 text-center">
            <p className="text-xs text-muted-foreground">{t('support.closed')}</p>
            <button
              type="button"
              onClick={() => void reopen()}
              className="mt-2 rounded-md border px-3 py-1.5 text-xs font-medium transition hover:border-primary hover:text-primary"
            >
              {t('support.reopen')}
            </button>
          </div>
        ) : null}
        <div ref={bottomRef} />
      </div>
      <form
        className="flex items-center gap-2 border-t p-2"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp,.pdf,.zip,.txt,.csv"
          className="hidden"
          aria-label={t('support.attach')}
          onChange={(e) => void attach(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={uploading || status === 'closed'}
          aria-label={t('support.attach')}
          title={t('support.attach')}
          className="rounded-md border p-2 text-muted-foreground transition hover:border-primary hover:text-primary disabled:opacity-40"
          onClick={() => fileRef.current?.click()}
        >
          <ImagePlus className="size-4" aria-hidden="true" />
        </button>
        <input
          className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={status === 'closed' ? t('support.closed') : t('support.placeholder')}
          aria-label={t('support.placeholder')}
          disabled={status === 'closed'}
        />
        <button
          type="submit"
          disabled={sending || status === 'closed' || !draft.trim()}
          aria-label={t('support.send')}
          className="rounded-md bg-primary p-2 text-primary-foreground disabled:opacity-50"
        >
          <Send className="size-4" aria-hidden="true" />
        </button>
      </form>
    </>
  )
}

function TicketPane({ visible }: { visible: boolean }) {
  const { t } = useI18n()
  const [ticketNo, setTicketNo] = useState<string | null>(null)
  const [thread, setThread] = useState<SupportTicketThread | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [orderNo, setOrderNo] = useState('')
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  // 挂载时取回本地记录的工单号；有工单则轮询线程。
  useEffect(() => {
    if (!visible) return
    setTicketNo(loadStoredTicketNo())
    setCreating(!loadStoredTicketNo())
  }, [visible])

  useEffect(() => {
    if (!visible || !ticketNo) return
    let cancelled = false
    const refresh = () => {
      fetchTicketThread(ticketNo)
        .then((th) => !cancelled && setThread(th))
        .catch((e) => !cancelled && setError(errorMessage(e)))
    }
    refresh()
    const timer = window.setInterval(refresh, TICKET_POLL_MS)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [visible, ticketNo])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [thread?.replies.length, visible])

  const submitNew = async () => {
    if (!title.trim() || !content.trim() || busy) return
    setBusy(true)
    setError(null)
    try {
      const tk = await createSupportTicket({
        title: title.trim(),
        content: content.trim(),
        ...(orderNo.trim() ? { bizNo: orderNo.trim() } : {}),
      })
      setTicketNo(tk.ticketNo)
      setCreating(false)
      setTitle('')
      setContent('')
      setOrderNo('')
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const submitReply = async () => {
    if (!ticketNo || !reply.trim() || busy) return
    setBusy(true)
    setError(null)
    try {
      await sendTicketReply(ticketNo, reply.trim())
      setReply('')
      const th = await fetchTicketThread(ticketNo)
      setThread(th)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const startNew = () => {
    clearTicketNo()
    setTicketNo(null)
    setThread(null)
    setCreating(true)
  }

  // 表单态：没有工单或主动"再提一单"。
  if (creating || (!ticketNo && !thread)) {
    return (
      <>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
          <p className="text-xs text-muted-foreground">{t('support.ticketHint')}</p>
          <input
            className="h-8 w-full rounded-md border bg-background px-2 text-sm"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('support.ticketTitleLabel')}
            aria-label={t('support.ticketTitleLabel')}
          />
          <textarea
            className="min-h-20 w-full rounded-md border bg-background p-2 text-sm"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t('support.ticketContent')}
            aria-label={t('support.ticketContent')}
          />
          <input
            className="h-8 w-full rounded-md border bg-background px-2 text-sm"
            value={orderNo}
            onChange={(e) => setOrderNo(e.target.value)}
            placeholder={t('support.ticketOrderNo')}
            aria-label={t('support.ticketOrderNo')}
          />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
        <div className="border-t p-2">
          <button
            type="button"
            disabled={busy || !title.trim() || !content.trim()}
            onClick={() => void submitNew()}
            className="w-full rounded-md bg-primary py-2 text-sm text-primary-foreground disabled:opacity-50"
          >
            {t('support.ticketSubmit')}
          </button>
        </div>
      </>
    )
  }

  // 线程态。
  return (
    <>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {thread ? (
          <>
            <div className="rounded-md bg-muted p-2 text-xs">
              <div className="font-medium text-foreground">{thread.ticket.title}</div>
              <div className="text-muted-foreground">
                {thread.ticket.ticketNo} · {t(`support.ticketStatus.${thread.ticket.status}` as Parameters<typeof t>[0], { defaultValue: thread.ticket.status })}
              </div>
            </div>
            {thread.replies.map((r) => (
              <div key={r.seq} className={cn('flex', r.replierType === 'reporter' ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[80%] rounded-lg px-2.5 py-1.5 text-sm',
                    r.replierType === 'reporter' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
                  )}
                >
                  <div className="whitespace-pre-wrap break-words">{r.content}</div>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </>
        ) : (
          <p className="pt-4 text-center text-xs text-muted-foreground">{t('support.loading')}</p>
        )}
        {error ? <p className="text-center text-xs text-destructive">{error}</p> : null}
      </div>
      <div className="border-t">
        <form
          className="flex items-center gap-2 p-2"
          onSubmit={(e) => {
            e.preventDefault()
            void submitReply()
          }}
        >
          <input
            className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder={t('support.ticketReplyPlaceholder')}
            aria-label={t('support.ticketReplyPlaceholder')}
          />
          <button
            type="submit"
            disabled={busy || !reply.trim()}
            aria-label={t('support.send')}
            className="rounded-md bg-primary p-2 text-primary-foreground disabled:opacity-50"
          >
            <Send className="size-4" aria-hidden="true" />
          </button>
        </form>
        <button
          type="button"
          onClick={startNew}
          className="w-full pb-2 text-center text-xs text-muted-foreground hover:text-foreground"
        >
          {t('support.ticketNew')}
        </button>
      </div>
    </>
  )
}
