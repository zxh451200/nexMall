/**
 * 小程序接口基地址。
 * - H5：默认走 devServer 的 /api 代理；
 * - 微信小程序：必须通过 `TARO_APP_API_BASE` 注入 HTTPS 域名，并加入后台 request 合法域名。
 */
const fallback = process.env.TARO_ENV === 'h5'
  ? '/api/v1'
  : 'https://api.example.com/api/v1'

export const API_BASE = (
  typeof __API_BASE__ === 'string' && __API_BASE__.trim()
    ? __API_BASE__.trim()
    : fallback
).replace(/\/+$/, '')

export const LOCALE = 'zh-CN'
