import Taro from '@tarojs/taro'

import { API_BASE } from '@/config'

import { api } from './request'

const VISITOR_KEY = 'mall-im-visitor'
const CONV_PREFIX = 'mall-im-conv:'

export interface SupportConversation {
  convNo: string
  status: string
  subject?: string
}

export interface SupportMessage {
  id?: string
  seq: number
  senderType: 'visitor' | 'agent' | 'system'
  senderName: string
  content: string
  createdAt: string
}

export interface SupportContext {
  bizType?: string
  bizNo?: string
  subject?: string
  visitorName?: string
}

function randomToken(): string {
  return `mini-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

export function getVisitorToken(): string {
  try {
    const existing = Taro.getStorageSync<string>(VISITOR_KEY)
    if (typeof existing === 'string' && existing.trim()) return existing.trim()
    const token = randomToken()
    Taro.setStorageSync(VISITOR_KEY, token)
    return token
  } catch {
    return randomToken()
  }
}

function convKey(input: SupportContext): string {
  return `${CONV_PREFIX}${input.bizType || 'general'}:${input.bizNo || ''}`
}

function loadConvNo(input: SupportContext): string {
  try {
    const value = Taro.getStorageSync<string>(convKey(input))
    return typeof value === 'string' ? value : ''
  } catch {
    return ''
  }
}

function saveConvNo(input: SupportContext, convNo: string): void {
  try {
    Taro.setStorageSync(convKey(input), convNo)
  } catch {
    // ignore
  }
}

function visitorName(input: SupportContext): string {
  return input.visitorName?.trim() || `访客 ${getVisitorToken().slice(-4).toUpperCase()}`
}

/** 打开（或幂等取回）某个业务上下文下的客服会话。 */
export async function openSupportConversation(input: SupportContext = {}): Promise<SupportConversation> {
  const cached = loadConvNo(input)
  if (cached) return { convNo: cached, status: 'open', subject: input.subject }
  const data = await api.post<SupportConversation>('/plugins/im/visitor/conversations', {
    visitorToken: getVisitorToken(),
    visitorName: visitorName(input),
    bizType: input.bizType || '',
    bizNo: input.bizNo || '',
    subject: input.subject || '',
  })
  saveConvNo(input, data.convNo)
  return data
}

export interface SupportThread {
  conversation: SupportConversation
  messages: SupportMessage[]
}

export async function reopenSupportConversation(convNo: string): Promise<SupportConversation> {
  return api.post<SupportConversation>(
    `/plugins/im/visitor/conversations/${encodeURIComponent(convNo)}/reopen`,
    {},
  )
}

export async function fetchSupportMessages(convNo: string, since = 0): Promise<SupportMessage[]> {
  return (await fetchSupportThread(convNo, since)).messages
}

export async function fetchSupportThread(convNo: string, since = 0): Promise<SupportThread> {
  const data = await api.get<{ conversation?: SupportConversation; messages?: SupportMessage[] }>(
    `/plugins/im/visitor/conversations/${encodeURIComponent(convNo)}/messages`,
    { since, limit: 200 },
  )
  return {
    conversation: data?.conversation ?? { convNo, status: 'open' },
    messages: Array.isArray(data?.messages) ? data.messages : [],
  }
}

export interface UploadedAttachment {
  url: string
  name: string
  kind: 'image' | 'file'
}

export async function uploadSupportFile(convNo: string, filePath: string): Promise<UploadedAttachment> {
  const res = await Taro.uploadFile({
    url: `${API_BASE}/plugins/im/visitor/attachments?convNo=${encodeURIComponent(convNo)}`,
    filePath,
    name: 'file',
  })
  let body: { code?: number; message?: string; data?: { url?: string; name?: string; kind?: 'image' | 'file' } } = {}
  try {
    body = JSON.parse(res.data)
  } catch {
    throw new Error('文件上传失败')
  }
  if (body.code !== 0 || !body.data?.url) {
    throw new Error(body.message || '文件上传失败')
  }
  return {
    url: body.data.url,
    name: body.data.name || '附件',
    kind: body.data.kind === 'file' ? 'file' : 'image',
  }
}

export function absoluteAttachmentUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url
  const origin = API_BASE.replace(/\/api\/v1\/?$/i, '')
  return `${origin}${url}`
}

export async function sendSupportMessage(convNo: string, content: string, name?: string): Promise<SupportMessage> {
  return api.post<SupportMessage>(`/plugins/im/visitor/conversations/${encodeURIComponent(convNo)}/messages`, {
    senderId: getVisitorToken(),
    senderName: name || visitorName({}),
    content,
  })
}
