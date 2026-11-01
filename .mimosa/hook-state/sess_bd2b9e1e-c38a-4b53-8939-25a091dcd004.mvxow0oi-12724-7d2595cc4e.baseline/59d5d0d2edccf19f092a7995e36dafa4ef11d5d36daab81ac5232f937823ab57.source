import { defineMock, genId, mockError } from '@/framework/request/mock'
import type { Order, OrderItem, Refund, Shipment } from './api'

const T = '2025-03-01T10:00:00.000Z'

interface StoredRefund extends Refund {
  idemKey?: string
}

const item = (skuId: string, title: string, qty: number, unitMinor: number): OrderItem => ({
  skuId,
  title,
  qty,
  unitMinor,
  totalMinor: qty * unitMinor,
})

const seed = (
  id: string,
  orderNo: string,
  status: string,
  totalMinor: number,
  items: OrderItem[],
  refundedMinor = 0,
): Order => ({
  id,
  orderNo,
  groupId: `18900000000000000${id.slice(-2)}`,
  status,
  totalMinor,
  refundedMinor,
  currency: 'USD',
  currencyExpert: 2,
  items,
  createdAt: T,
})

let items: Order[] = [
  seed('1880000000000000001', 'NX202503010001', 'pending', 1999, [
    item('1880000000000000101', 'Classic Cotton Tee / S', 1, 1999),
  ]),
  seed(
    '1880000000000000002',
    'NX202503010002',
    'paid',
    12900,
    [item('1880000000000000201', 'Trail Running Shoes', 1, 12900)],
    2900,
  ),
  seed('1880000000000000003', 'NX202503010003', 'shipped', 4599, [
    item('1880000000000000301', 'Ceramic Pour-over Set', 1, 4599),
  ]),
  seed('1880000000000000004', 'NX202503010004', 'completed', 6999, [
    item('1880000000000000401', 'USB-C Charging Hub', 1, 6999),
  ]),
  seed('1880000000000000005', 'NX202503010005', 'cancelled', 8999, [
    item('1880000000000000501', 'Linen Bed Sheet Set', 1, 8999),
  ]),
  seed('1880000000000000006', 'NX202503010006', 'refunded', 4999, [
    item('1880000000000000601', 'Canvas Tote Bag', 1, 4999),
  ], 4999),
]

const refunds: Record<string, StoredRefund[]> = {
  '1880000000000000002': [
    { id: '1880000000000000901', amountMinor: 2900, reason: '尺码不合适', createdAt: '2025-03-02T09:00:00.000Z' },
  ],
  '1880000000000000006': [
    { id: '1880000000000000902', amountMinor: 4999, reason: '商品破损', createdAt: '2025-03-03T09:00:00.000Z' },
  ],
}

// 一单一发货单：已发货 / 已完成订单各预置一条，便于在详情里直接演示轨迹推进。
const shipments: Record<string, Shipment> = {
  '1880000000000000003': {
    id: '1880000000000000801',
    orderId: '1880000000000000003',
    carrier: 'SF Express',
    trackingNo: 'SF1029384756',
    status: 'in_transit',
    shippedAt: '2025-03-02T10:00:00.000Z',
    deliveredAt: null,
  },
  '1880000000000000004': {
    id: '1880000000000000802',
    orderId: '1880000000000000004',
    carrier: 'DHL',
    trackingNo: 'DHL7788990011',
    status: 'delivered',
    shippedAt: '2025-03-03T10:00:00.000Z',
    deliveredAt: '2025-03-05T10:00:00.000Z',
  },
}


const trackingEvents = (id: string) => {
  const shipment = findShipment(id)
  const base = new Date(shipment.shippedAt).getTime()
  return [
    { id: `${id}-2`, shipmentId: id, carrier: shipment.carrier, trackingNo: shipment.trackingNo, status: 'in_transit', description: 'Picked up', location: 'Shenzhen', occurredAt: new Date(base).toISOString() },
    { id: `${id}-1`, shipmentId: id, carrier: shipment.carrier, trackingNo: shipment.trackingNo, status: 'created', description: 'Label created', location: 'Shenzhen', occurredAt: new Date(base - 3600_000).toISOString() },
  ]
}

const findShipment = (id: string) =>
  Object.values(shipments).find((x) => x.id === id) ?? mockError(404, 'Not found')
const shipmentsOf = (orderId: string) => (shipments[orderId] ? [shipments[orderId]] : [])

const find = (id: string) => items.find((x) => x.id === id) ?? mockError(404, 'Not found')
const order = (a: Order, b: Order) => b.id.localeCompare(a.id)
const detailView = (row: Order) => ({
  ...row,
  refundedMinor: row.refundedMinor ?? 0,
  refunds: refunds[row.id] ?? [],
})
const listView = (row: Order) => {
  const { items: _items, refunds: _refunds, ...rest } = row
  void _items
  void _refunds
  return rest
}

// 与后端状态机一致：pending→cancelled、paid→shipped、shipped→completed。
const transitions: Record<string, string[]> = {
  pending: ['cancelled'],
  paid: ['shipped'],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
  refunded: [],
}

const REFUND_BLOCKED = ['pending', 'cancelled', 'refunded']

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)

/**
 * mock 模式下面单接口不存在，本地拼一张可打印的占位面单，
 * 让「打印面单」按钮在没有后端时也能走完整个打开新标签页的流程。
 */
export function mockShipmentLabelHtml(id: string, info?: { carrier?: string; trackingNo?: string }) {
  const row = Object.values(shipments).find((x) => x.id === id)
  const carrier = escapeHtml(info?.carrier ?? row?.carrier ?? '-')
  const trackingNo = escapeHtml(info?.trackingNo ?? row?.trackingNo ?? '-')
  const shipmentId = escapeHtml(id)
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Shipping label ${trackingNo}</title>
<style>
  body { margin: 0; padding: 16px; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #111; }
  .label { max-width: 420px; border: 2px solid #111; border-radius: 8px; padding: 16px; }
  .brand { font-size: 12px; letter-spacing: .2em; text-transform: uppercase; color: #666; }
  .carrier { margin: 8px 0 0; font-size: 22px; font-weight: 700; }
  .barcode { margin: 20px 0 6px; height: 64px; background: repeating-linear-gradient(90deg, #111 0 3px, #fff 3px 6px); }
  .tracking { margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 18px; letter-spacing: .08em; }
  .meta { margin-top: 16px; font-size: 12px; color: #666; }
  .note { margin-top: 12px; padding: 8px; background: #fff6d6; border: 1px solid #e6c200; font-size: 12px; }
  @media print { body { padding: 0; } .note { display: none; } }
</style>
</head>
<body>
  <div class="label">
    <div class="brand">NexMall Shipping Label</div>
    <p class="carrier">${carrier}</p>
    <div class="barcode" aria-hidden="true"></div>
    <p class="tracking">${trackingNo}</p>
    <div class="meta">Shipment ID: ${shipmentId}</div>
    <div class="note">Mock 预览：VITE_MOCK=true 时的本地占位面单，未连接后端。</div>
  </div>
</body>
</html>`
}

defineMock([
  {
    method: 'GET',
    url: '/orders',
    handler: ({ query }) => {
      let rows = items.slice()
      const status = String(query.status ?? '').trim()
      if (status) rows = rows.filter((x) => x.status === status)
      rows.sort(order)
      const page = Number(query.page ?? 1)
      const pageSize = Number(query.pageSize ?? 10)
      return {
        list: rows.slice((page - 1) * pageSize, page * pageSize).map(listView),
        total: rows.length,
        page,
        pageSize,
      }
    },
  },
  // 固定路径必须先于 /:id 注册。
  {
    method: 'GET',
    url: '/orders/:id/refunds',
    handler: ({ params }) => {
      find(params.id)
      return refunds[params.id] ?? []
    },
  },
  {
    method: 'GET',
    url: '/orders/:id/shipments',
    handler: ({ params }) => {
      find(params.id)
      return shipmentsOf(params.id)
    },
  },
  { method: 'GET', url: '/orders/:id', handler: ({ params }) => detailView(find(params.id)) },
  {
    method: 'PUT',
    url: '/orders/:id/status',
    handler: ({ params, body }) => {
      const cur = find(params.id)
      const next = String(body?.status ?? '')
      if (!(transitions[cur.status] ?? []).includes(next)) {
        mockError(409, 'illegal transition')
      }
      const row: Order = { ...cur, status: next }
      items = items.map((x) => (x.id === cur.id ? row : x))
      return row
    },
  },
  {
    method: 'POST',
    url: '/orders/:id/shipment',
    handler: ({ params, body }) => {
      const cur = find(params.id)
      // 与后端一致：先判重复发货，再判订单状态。
      if (shipments[cur.id]) mockError(409, 'already shipped')
      if (cur.status !== 'paid') mockError(409, 'order not shippable')
      const carrier = String(body?.carrier ?? '').trim()
      const trackingNo = String(body?.trackingNo ?? '').trim()
      if (!carrier) mockError(400, 'carrier required')
      if (!trackingNo) mockError(400, 'trackingNo required')
      const row: Shipment = {
        id: genId(),
        orderId: cur.id,
        carrier,
        trackingNo,
        status: 'created',
        shippedAt: new Date().toISOString(),
        deliveredAt: null,
      }
      shipments[cur.id] = row
      const next: Order = { ...cur, status: 'shipped' }
      items = items.map((x) => (x.id === cur.id ? next : x))
      return row
    },
  },
  {
    method: 'PUT',
    url: '/shipments/:id/status',
    handler: ({ params, body }) => {
      const cur = findShipment(params.id)
      const next = String(body?.status ?? '')
      if (next !== 'in_transit' && next !== 'delivered') mockError(400, 'invalid status')
      if (cur.status === 'delivered' && next === 'in_transit') mockError(409, 'status regression')
      const row: Shipment = {
        ...cur,
        status: next,
        deliveredAt:
          next === 'delivered' ? (cur.deliveredAt ?? new Date().toISOString()) : (cur.deliveredAt ?? null),
      }
      shipments[row.orderId] = row
      return row
    },
  },
  {
    method: 'POST',
    url: '/orders/:id/refund',
    handler: ({ params, body }) => {
      const cur = find(params.id)
      if (REFUND_BLOCKED.includes(cur.status)) mockError(409, 'refund not allowed for this status')
      const list = refunds[cur.id] ?? []
      const idemKey = String(body?.idemKey ?? '').trim()
      // 幂等：同一个 idemKey 重复提交直接返回当前结果。
      if (idemKey && list.some((r) => r.idemKey === idemKey)) return detailView(cur)

      const remaining = cur.totalMinor - (cur.refundedMinor ?? 0)
      if (remaining <= 0) mockError(409, 'nothing to refund')
      const requested = Math.trunc(Number(body?.amountMinor ?? 0))
      const amountMinor = requested > 0 ? requested : remaining
      if (amountMinor > remaining) mockError(400, 'refund amount exceeds remaining')
      if (amountMinor <= 0) mockError(400, 'invalid refund amount')

      const rec: StoredRefund = {
        id: genId(),
        amountMinor,
        reason: String(body?.reason ?? '').trim(),
        createdAt: new Date().toISOString(),
        idemKey,
      }
      refunds[cur.id] = [...list, rec]
      const refundedMinor = (cur.refundedMinor ?? 0) + amountMinor
      const next: Order = {
        ...cur,
        refundedMinor,
        status: refundedMinor >= cur.totalMinor ? 'refunded' : cur.status,
      }
      items = items.map((x) => (x.id === cur.id ? next : x))
      return detailView(next)
    },
  },
  {
    method: 'GET',
    url: '/shipments/:id/tracking',
    handler: ({ params }) => trackingEvents(params.id),
  },
  {
    method: 'POST',
    url: '/shipments/:id/track',
    handler: ({ params }) => trackingEvents(params.id),
  },
  {
    method: 'GET',
    url: '/shipments/:id/tracking',
    handler: ({ params }) => trackingEvents(params.id),
  },
  {
    method: 'POST',
    url: '/shipments/:id/track',
    handler: ({ params }) => trackingEvents(params.id),
  },
])
