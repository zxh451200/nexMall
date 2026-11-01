import { useCallback, useEffect, useRef, useState } from 'react'
import { Image, Input, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'

import { Empty, Loading } from '@/components/ui'
import { formatDate } from '@/lib/date'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { openSupportConversation, fetchSupportThread, sendSupportMessage, reopenSupportConversation, uploadSupportFile, absoluteAttachmentUrl } from '@/services/support'
import { useSession } from '@/stores/session'
import type { SupportConversation, SupportMessage } from '@/services/support'

const POLL_MS = 2500

export default function SupportPage() {
  const router = useRouter()
  const member = useSession((state) => state.member)
  const [conv, setConv] = useState<SupportConversation | null>(null)
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const lastSeq = useRef(0)

  const context = {
    bizType: router.params.bizType || '',
    bizNo: router.params.bizNo || '',
    subject: router.params.subject || '',
    visitorName: member?.nickname || '',
  }

  const merge = useCallback((rows: SupportMessage[]) => {
    if (rows.length === 0) return
    setMessages((cur) => {
      const seen = new Set(cur.map((item) => item.seq))
      const next = [...cur, ...rows.filter((item) => !seen.has(item.seq))]
      lastSeq.current = next.reduce((max, item) => Math.max(max, item.seq), 0)
      return next
    })
  }, [])

  const load = useCallback(async (convNo: string, since = 0) => {
    const thread = await fetchSupportThread(convNo, since)
    setConv((cur) => ({ ...(cur ?? thread.conversation), ...thread.conversation }))
    merge(thread.messages)
  }, [merge])

  useEffect(() => {
    setTitle(context.subject ? '联系客服' : '在线客服')
    let alive = true
    ;(async () => {
      try {
        const opened = await openSupportConversation(context)
        if (!alive) return
        setConv(opened)
        setLoading(true)
        await load(opened.convNo, 0)
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : '客服会话加载失败')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
    // context 来自路由参数，进入页面后不变
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!conv?.convNo) return
    let busy = false
    const timer = setInterval(() => {
      if (busy) return
      busy = true
      load(conv.convNo, lastSeq.current)
        .catch(() => undefined)
        .finally(() => {
          busy = false
        })
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [conv?.convNo, load])

  useEffect(() => {
    if (messages.length === 0) return
    setTimeout(() => {
      void Taro.pageScrollTo({ scrollTop: 9_999_999, duration: 120 })
    }, 30)
  }, [messages.length])

  const reopen = async () => {
    if (!conv) return
    try {
      const next = await reopenSupportConversation(conv.convNo)
      setConv(next)
      toast('已重新接入客服', 'success')
    } catch (err) {
      toastError(err)
    }
  }

  const sendImage = async () => {
    if (!conv || sending || conv.status === 'closed') return
    try {
      const picked = await Taro.chooseImage({ count: 1, sizeType: ['compressed'], sourceType: ['album', 'camera'] })
      const filePath = picked.tempFilePaths?.[0]
      if (!filePath) return
      setSending(true)
      const uploaded = await uploadSupportFile(conv.convNo, filePath)
      const message = await sendSupportMessage(conv.convNo, `!img ${uploaded.url}`, member?.nickname || undefined)
      merge([message])
    } catch (err) {
      toastError(err)
    } finally {
      setSending(false)
    }
  }

  const sendFile = async () => {
    if (!conv || sending || conv.status === 'closed') return
    try {
      const picked = await Taro.chooseMessageFile({ count: 1, type: 'file', extension: ['pdf', 'zip', 'txt', 'csv'] })
      const file = picked.tempFiles?.[0]
      if (!file?.path) return
      setSending(true)
      const uploaded = await uploadSupportFile(conv.convNo, file.path)
      const content = `!file ${uploaded.url}|${encodeURIComponent(file.name || uploaded.name)}`
      const message = await sendSupportMessage(conv.convNo, content, member?.nickname || undefined)
      merge([message])
    } catch (err) {
      toastError(err)
    } finally {
      setSending(false)
    }
  }

  const openAttachment = async (url: string) => {
    const full = absoluteAttachmentUrl(url)
    try {
      const downloaded = await Taro.downloadFile({ url: full })
      if (/\.pdf$/i.test(url)) {
        await Taro.openDocument({ filePath: downloaded.tempFilePath, fileType: 'pdf' })
      } else {
        toast('文件已下载', 'success')
      }
    } catch {
      void Taro.setClipboardData({ data: full })
    }
  }

  const send = async () => {
    const content = draft.trim()
    if (!content || !conv || sending) return
    if (conv.status === 'closed') {
      toast('会话已结束，请重新进入客服')
      return
    }
    setSending(true)
    setDraft('')
    try {
      const message = await sendSupportMessage(conv.convNo, content, member?.nickname || undefined)
      merge([message])
    } catch (err) {
      setDraft(content)
      toastError(err)
    } finally {
      setSending(false)
    }
  }

  if (loading && !conv) {
    return (
      <View className="page">
        <Loading text="正在接入客服…" />
      </View>
    )
  }

  if (error && !conv) {
    return (
      <View className="page">
        <Empty text={error}>
          <View
            className="btn btn--ghost btn--small"
            style={{ margin: '24px auto 0', width: '220px' }}
            onClick={() => void Taro.redirectTo({ url: '/subpackages/member/support/index' })}
          >
            <Text>重新连接</Text>
          </View>
        </Empty>
      </View>
    )
  }

  return (
    <View className="page support-page">
      <View className="card support-context">
        <View className="row row--between">
          <Text className="strong">NexMall 在线客服</Text>
          <Text className={`badge ${conv?.status === 'closed' ? 'badge--muted' : 'badge--success'}`}>
            {conv?.status === 'closed' ? '已结束' : '在线'}
          </Text>
        </View>
        <Text className="muted tiny">
          {context.subject || '商品、订单、物流或售后问题，都可以在这里留言。'}
        </Text>
        {conv?.convNo ? <Text className="muted tiny">会话号 {conv.convNo}</Text> : null}
        {conv?.status === 'closed' ? (
          <View className="btn btn--ghost btn--small" style={{ marginBlockStart: '12px' }} onClick={() => void reopen()}>
            <Text>重新连接客服</Text>
          </View>
        ) : null}
      </View>

      <View className="support-thread">
        {messages.length === 0 ? (
          <Text className="muted tiny support-empty">发送第一条消息，客服会尽快回复。</Text>
        ) : (
          messages.map((message) => {
            const mine = message.senderType === 'visitor'
            const system = message.senderType === 'system'
            if (system) {
              return (
                <Text key={message.seq} className="muted tiny support-system">
                  {message.content}
                </Text>
              )
            }
            const imageUrl = message.content.startsWith('!img ') ? message.content.slice(5).trim() : ''
            const filePayload = message.content.startsWith('!file ') ? message.content.slice(6).trim() : ''
            const [fileUrl, encodedName = ''] = filePayload.split('|')
            let fileName = ''
            try {
              fileName = encodedName ? decodeURIComponent(encodedName) : ''
            } catch {
              fileName = ''
            }
            return (
              <View key={message.seq} className={`support-row ${mine ? 'support-row--mine' : ''}`}>
                <View className={`support-bubble ${mine ? 'support-bubble--mine' : ''}`}>
                  <Text className="support-sender">
                    {message.senderName || (mine ? '我' : '客服')} · {formatDate(message.createdAt)}
                  </Text>
                  {imageUrl ? (
                    <Image
                      className="support-image"
                      src={absoluteAttachmentUrl(imageUrl)}
                      mode="widthFix"
                      onClick={() => void Taro.previewImage({ urls: [absoluteAttachmentUrl(imageUrl)] })}
                    />
                  ) : fileUrl ? (
                    <Text className="support-file" onClick={() => void openAttachment(fileUrl)}>
                      📎 {fileName || '文件'} · 点击下载
                    </Text>
                  ) : (
                    <Text className="support-text" selectable>
                      {message.content}
                    </Text>
                  )}
                </View>
              </View>
            )
          })
        )}
      </View>

      {error ? <Text className="muted tiny support-error">{error}</Text> : null}

      <View className="support-composer">
        <View
          className={`btn btn--ghost btn--small ${sending || conv?.status === 'closed' ? 'btn--disabled' : ''}`}
          onClick={() => void sendImage()}
        >
          <Text>图片</Text>
        </View>
        <View
          className={`btn btn--ghost btn--small ${sending || conv?.status === 'closed' ? 'btn--disabled' : ''}`}
          onClick={() => void sendFile()}
        >
          <Text>文件</Text>
        </View>
        <Input
          className="input grow"
          value={draft}
          placeholder={conv?.status === 'closed' ? '会话已结束' : '输入消息…'}
          confirmType="send"
          disabled={conv?.status === 'closed' || sending}
          onInput={(event) => setDraft(event.detail.value)}
          onConfirm={() => void send()}
        />
        <View
          className={`btn btn--small ${sending || conv?.status === 'closed' || !draft.trim() ? 'btn--disabled' : ''}`}
          onClick={() => void send()}
        >
          <Text>{sending ? '发送中' : '发送'}</Text>
        </View>
      </View>
    </View>
  )
}
