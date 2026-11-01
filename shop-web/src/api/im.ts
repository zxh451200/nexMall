import { api } from '@/lib/api'
import { getMemberToken } from '@/lib/session'

/** 访客身份与 IM 会话存储键（独立于购物袋 anonToken：结算清 token 不丢客服会话）。 */
const VISITOR_KEY = 'mall-im-visitor'
const CONV_KEY = 'mall-im-conv'

function randomToken(): string {
  const b = new Uint8Array(16)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

export function getVisitorToken(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_KEY)
    if (existing && existing.trim()) return existing.trim()
    const token = randomToken()
    window.localStorage.setItem(VISITOR_KEY, token)
    return token
  } catch {
    return randomToken()
  }
}

function loadConvNo(): string | null {
  try {
    return window.localStorage.getItem(CONV_KEY)?.trim() || null
  } catch {
    return null
  }
}

function saveConvNo(no: string): void {
  try {
    window.localStorage.setItem(CONV_KEY, no)
  } catch {
    // ignore
  }
}

export interface SupportConversation {
  convNo: string
  status: string
}

export interface SupportMessage {
  seq: number
  senderType: 'visitor' | 'agent' | 'system'
  senderName: string
  content: string
  createdAt: string
}

export interface SupportThread {
  conversation: SupportConversation
  messages: SupportMessage[]
}

function visitorName(): string {
  return getMemberToken() ? 'Member' : `Guest ${getVisitorToken().slice(0, 4).toUpperCase()}`
}

/** 打开（或幂等取回）通用咨询会话；convNo 持久化在本地，刷新后仍是同一会话。
 *  访客公开接口统一在 /plugins/im/visitor 前缀下（与坐席接口分开注册）。 */
export async function openSupportConversation(): Promise<SupportConversation> {
  const existing = loadConvNo()
  if (existing) return { convNo: existing, status: 'open' }
  const memberToken = getMemberToken()
  const data = await api.post<SupportConversation>('/plugins/im/visitor/conversations', {
    visitorToken: getVisitorToken(),
    visitorName: visitorName(),
    ...(memberToken ? { senderId: memberToken } : {}),
  })
  saveConvNo(data.convNo)
  return data
}

/** 增量拉取会话与消息：since=0 表示全量（每 3 秒轮询兜底，SSE 可用时仅作降级）。 */
export async function fetchSupportThread(convNo: string, since = 0): Promise<SupportThread> {
  const data = await api.get<{ conversation?: SupportConversation; messages?: SupportMessage[] }>(
    `/plugins/im/visitor/conversations/${convNo}/messages`,
    { since, limit: 200 },
  )
  return {
    conversation: data?.conversation ?? { convNo, status: 'open' },
    messages: Array.isArray(data?.messages) ? data.messages : [],
  }
}

export async function fetchSupportMessages(convNo: string, since = 0): Promise<SupportMessage[]> {
  return (await fetchSupportThread(convNo, since)).messages
}

/** 访客重新打开被坐席关闭的会话（会话号即能力令牌）。 */
export async function reopenSupportConversation(convNo: string): Promise<SupportConversation> {
  return api.post<SupportConversation>(`/plugins/im/visitor/conversations/${encodeURIComponent(convNo)}/reopen`, {})
}

export async function uploadSupportAttachment(
  convNo: string,
  file: File,
): Promise<{ url: string; name: string; size: number; mime: string; kind: 'image' | 'file' }> {
  const form = new FormData()
  form.append('file', file)
  return api.post(`/plugins/im/visitor/attachments?convNo=${encodeURIComponent(convNo)}`, form)
}

export async function sendSupportMessage(convNo: string, content: string): Promise<SupportMessage> {
  return api.post<SupportMessage>(`/plugins/im/visitor/conversations/${convNo}/messages`, {
    senderId: getVisitorToken(),
    senderName: visitorName(),
    content,
  })
}

/** 访客实时流（会话号即能力令牌）；返回关闭函数，断流由调用方回落轮询。 */
export function openSupportStream(convNo: string, onEvent: () => void, onError: () => void): () => void {
  try {
    const es = new EventSource(`/api/v1/plugins/im/visitor/stream/${encodeURIComponent(convNo)}`)
    let closed = false
    es.onmessage = () => {
      if (!closed) onEvent()
    }
    es.onerror = () => {
      if (!closed) {
        closed = true
        es.close()
        onError()
      }
    }
    return () => {
      if (!closed) {
        closed = true
        es.close()
      }
    }
  } catch {
    onError()
    return () => {}
  }
}

// ---- 售后工单（/plugins/ticket 公开接口）----

const TICKET_KEY = 'mall-ticket-no'

function loadTicketNo(): string | null {
  try {
    return window.localStorage.getItem(TICKET_KEY)?.trim() || null
  } catch {
    return null
  }
}

function saveTicketNo(no: string): void {
  try {
    window.localStorage.setItem(TICKET_KEY, no)
  } catch {
    // ignore
  }
}

export function clearTicketNo(): void {
  try {
    window.localStorage.removeItem(TICKET_KEY)
  } catch {
    // ignore
  }
}

export interface SupportTicketThread {
  ticket: {
    ticketNo: string
    title: string
    status: string
    bizNo?: string
  }
  replies: Array<{
    seq: number
    replierType: 'reporter' | 'agent' | 'system'
    replierName: string
    content: string
    createdAt: string
  }>
}

export async function createSupportTicket(input: {
  title: string
  content: string
  bizNo?: string
}): Promise<SupportTicketThread['ticket']> {
  const data = await api.post<SupportTicketThread['ticket']>('/plugins/ticket/visitor/tickets', {
    title: input.title,
    content: input.content,
    ...(input.bizNo ? { bizType: 'trade_group', bizNo: input.bizNo } : {}),
    reporterType: 'reporter',
    reporterId: getVisitorToken(),
    reporterName: visitorName(),
  })
  saveTicketNo(data.ticketNo)
  return data
}

export async function fetchTicketThread(ticketNo: string): Promise<SupportTicketThread> {
  const data = await api.get<SupportTicketThread>(`/plugins/ticket/visitor/tickets/${encodeURIComponent(ticketNo)}`)
  return data
}

export async function sendTicketReply(ticketNo: string, content: string): Promise<unknown> {
  return api.post(`/plugins/ticket/visitor/tickets/${encodeURIComponent(ticketNo)}/replies`, {
    reporterId: getVisitorToken(),
    reporterName: visitorName(),
    content,
  })
}

export function loadStoredTicketNo(): string | null {
  return loadTicketNo()
}
