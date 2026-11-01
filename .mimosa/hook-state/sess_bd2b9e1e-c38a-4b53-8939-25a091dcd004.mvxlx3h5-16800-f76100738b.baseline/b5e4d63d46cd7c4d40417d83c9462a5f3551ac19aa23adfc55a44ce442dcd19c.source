import { t, type MessageKey } from '@/i18n'

/** 后端状态码（含常见别名）到字典 key 的映射。 */
const STATUS_KEYS: Record<string, MessageKey> = {
  created: 'status.pending',
  pending: 'status.pending',
  pending_payment: 'status.pending',
  unpaid: 'status.pending',
  paid: 'status.paid',
  success: 'status.paid',
  succeeded: 'status.paid',
  cancelled: 'status.cancelled',
  canceled: 'status.cancelled',
  failed: 'status.failed',
  shipped: 'status.shipped',
  fulfilled: 'status.completed',
  completed: 'status.completed',
  refunded: 'status.refunded',
}

export function orderStatusLabel(status: string | null | undefined): string {
  if (!status) return t('status.unknown')
  const key = status.trim().toLowerCase()
  const messageKey = STATUS_KEYS[key]
  return messageKey ? t(messageKey) : status
}

export function isPositiveStatus(status: string | null | undefined): boolean {
  const key = (status ?? '').trim().toLowerCase()
  return key === 'paid' || key === 'success' || key === 'succeeded' || key === 'shipped' || key === 'fulfilled' || key === 'completed'
}
