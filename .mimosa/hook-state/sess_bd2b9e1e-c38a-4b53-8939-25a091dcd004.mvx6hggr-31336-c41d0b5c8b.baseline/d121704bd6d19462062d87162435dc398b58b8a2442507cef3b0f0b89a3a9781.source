export function formatDate(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value.slice(0, 10)
  const pad = (num: number) => String(num).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatDay(value: string | null | undefined): string {
  const text = formatDate(value)
  return text ? text.slice(0, 10) : ''
}

export function remainingText(endAt: string | null | undefined): string {
  if (!endAt) return ''
  const end = new Date(endAt).getTime()
  if (Number.isNaN(end)) return ''
  const diff = end - Date.now()
  if (diff <= 0) return '已结束'
  const hours = Math.floor(diff / 3600000)
  const minutes = Math.floor((diff % 3600000) / 60000)
  return hours > 0 ? `${hours} 小时 ${minutes} 分` : `${minutes} 分`
}
