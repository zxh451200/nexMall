import type { Address, OrderAddress } from '@/types/mall'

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

export function addressRegion(address: Address): string {
  return [address.locality, address.region2, address.region1, address.postalCode]
    .map((value) => value.trim())
    .filter(Boolean)
    .join(', ')
}

/** 地址簿 → 结算快照；收件人取 nativeName。 */
export function toOrderAddress(address: Address): OrderAddress {
  return {
    recipientName: address.nativeName.trim(),
    phone: address.phone.trim(),
    country: address.country.trim().toUpperCase(),
    region1: address.region1.trim(),
    region2: address.region2.trim(),
    locality: address.locality.trim(),
    postalCode: address.postalCode.trim(),
    street1: address.street1.trim(),
    street2: address.street2.trim(),
    freeText: address.freeText.trim(),
  }
}

export function emptyAddressInput(): Omit<Address, 'id'> {
  return {
    country: 'CN',
    region1: '',
    region2: '',
    locality: '',
    postalCode: '',
    street1: '',
    street2: '',
    freeText: '',
    phone: '',
    nativeName: '',
    isDefault: false,
  }
}
