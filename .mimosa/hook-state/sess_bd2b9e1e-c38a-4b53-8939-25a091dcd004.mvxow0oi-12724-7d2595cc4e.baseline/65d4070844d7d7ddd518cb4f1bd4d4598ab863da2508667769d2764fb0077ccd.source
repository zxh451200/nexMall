import { defineMock } from '@/framework/request/mock'
import type { Market } from './api'

const T = '2025-03-01T10:00:00.000Z'

// GET /markets 无分页，直接返回数组（与后端 pricing 模块一致）。
const items: Market[] = [
  {
    id: '1880000000000000001',
    code: 'US',
    name: 'United States',
    baseCurrency: 'USD',
    priceDisplay: 'tax_exclusive',
    markupBp: 0,
    roundingStep: 1,
    timezone: 'America/New_York',
    status: 'active',
    createdAt: T,
    updatedAt: T,
  },
  {
    id: '1880000000000000002',
    code: 'EU',
    name: 'European Union',
    baseCurrency: 'EUR',
    priceDisplay: 'tax_inclusive',
    markupBp: 1500,
    roundingStep: 5,
    timezone: 'Europe/Berlin',
    status: 'active',
    createdAt: T,
    updatedAt: T,
  },
  {
    id: '1880000000000000003',
    code: 'CN',
    name: 'China',
    baseCurrency: 'CNY',
    priceDisplay: 'tax_inclusive',
    markupBp: 500,
    roundingStep: 1,
    timezone: 'Asia/Shanghai',
    status: 'active',
    createdAt: T,
    updatedAt: T,
  },
]

defineMock([{ method: 'GET', url: '/markets', handler: () => items }])
