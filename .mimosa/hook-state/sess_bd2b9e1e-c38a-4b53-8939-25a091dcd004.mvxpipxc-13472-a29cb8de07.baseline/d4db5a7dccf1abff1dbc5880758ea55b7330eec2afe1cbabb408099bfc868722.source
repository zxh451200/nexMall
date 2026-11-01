import { defineMock } from '@/framework/request/mock'

import type { AnalyticsEvent, EventSummaryItem } from './api'

const names = ['page_view', 'product_view', 'add_to_cart', 'begin_checkout', 'purchase'] as const

function day(offset: number): string {
  const date = new Date()
  date.setDate(date.getDate() - offset)
  return date.toISOString().slice(0, 10)
}

const summary: EventSummaryItem[] = Array.from({ length: 7 }, (_, index) => {
  const offset = 6 - index
  return names.map((name, nameIndex) => ({
    day: day(offset),
    name,
    count: (index + 1) * (nameIndex + 2) + (name === 'purchase' ? 0 : 3),
  }))
}).flat()

const events: AnalyticsEvent[] = Array.from({ length: 24 }, (_, index) => ({
  id: String(1880000000000000000n + BigInt(index)),
  name: names[index % names.length],
  path: index % 3 === 0 ? '/p/1880000000000000001' : index % 3 === 1 ? '/' : '/cart',
  anonId: `anon-${index}`,
  memberId: index % 4 === 0 ? '1880000000000000100' : '0',
  productId: index % 3 === 0 ? '1880000000000000001' : '0',
  skuId: index % 3 === 0 ? '1880000000000000101' : '0',
  groupId: names[index % names.length] === 'purchase' ? '1880000000000000200' : '0',
  props: {},
  createdAt: new Date(Date.now() - index * 3600_000).toISOString(),
}))

defineMock([
  {
    method: 'GET',
    url: '/events/summary',
    handler: ({ query }) => {
      const days = Number(query.days ?? 7)
      return { days, items: summary.slice(-days * names.length) }
    },
  },
  {
    method: 'GET',
    url: '/events',
    handler: ({ query }) => {
      const name = String(query.name ?? '').trim()
      const page = Number(query.page ?? 1)
      const pageSize = Number(query.pageSize ?? 10)
      const rows = name ? events.filter((event) => event.name === name) : events
      return {
        list: rows.slice((page - 1) * pageSize, page * pageSize),
        total: rows.length,
        page,
        pageSize,
      }
    },
  },
])
