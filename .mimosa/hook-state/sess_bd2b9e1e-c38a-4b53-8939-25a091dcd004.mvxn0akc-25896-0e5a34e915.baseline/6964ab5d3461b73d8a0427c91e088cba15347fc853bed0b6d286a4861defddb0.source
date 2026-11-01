import type { Address } from '@/types/mall'

/** 地址卡片主行：优先自由文本，其次街道，最后城市/收件人。 */
export function addressHeadline(address: Address): string {
  const freeText = address.freeText.trim()
  if (freeText) return freeText
  const street = [address.street1, address.street2]
    .map((value) => value.trim())
    .filter(Boolean)
    .join(', ')
  if (street) return street
  return address.locality.trim() || address.nativeName.trim()
}

/** 城市 / 地区 / 省州 / 邮编，紧凑拼接。 */
export function addressRegion(address: Address): string {
  return [address.locality, address.region2, address.region1, address.postalCode]
    .map((value) => value.trim())
    .filter(Boolean)
    .join(', ')
}
