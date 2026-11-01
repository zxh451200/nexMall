import { useCallback, useEffect, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'

import { Empty, ErrorState, Loading } from '@/components/ui'
import { addressHeadline, addressRegion } from '@/lib/address'
import { confirm, setTitle, toast, toastError } from '@/lib/feedback'
import { deleteAddress, fetchAddresses, updateAddress } from '@/services/member'
import type { Address, AddressInput } from '@/types/mall'

const ADDRESS_KEY = 'checkout-address'

function inputOf(address: Address, isDefault = address.isDefault): AddressInput {
  return {
    country: address.country,
    region1: address.region1,
    region2: address.region2,
    locality: address.locality,
    postalCode: address.postalCode,
    street1: address.street1,
    street2: address.street2,
    freeText: address.freeText,
    phone: address.phone,
    nativeName: address.nativeName,
    isDefault,
  }
}

export default function AddressesPage() {
  const router = useRouter()
  const selectMode = router.params.select === '1'
  const [list, setList] = useState<Address[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setList(await fetchAddresses())
    } catch (err) {
      setError(err instanceof Error ? err.message : '地址加载失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setTitle(selectMode ? '选择地址' : '收货地址')
  }, [selectMode])

  useDidShow(() => {
    void load()
  })

  const choose = (address: Address) => {
    if (!selectMode) return
    try {
      Taro.setStorageSync(ADDRESS_KEY, JSON.stringify(address))
    } catch {
      toast('地址暂存失败，请重试')
      return
    }
    void Taro.navigateBack()
  }

  const setDefault = async (address: Address) => {
    if (busyId) return
    setBusyId(address.id)
    try {
      await updateAddress(address.id, inputOf(address, true))
      toast('已设为默认地址', 'success')
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setBusyId('')
    }
  }

  const remove = async (address: Address) => {
    if (busyId) return
    if (!(await confirm('删除后不可恢复，确认删除这个地址？', '删除地址'))) return
    setBusyId(address.id)
    try {
      await deleteAddress(address.id)
      toast('已删除', 'success')
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setBusyId('')
    }
  }

  return (
    <View className="page">
      {loading && list.length === 0 ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && list.length === 0 ? <Empty text="还没有收货地址" /> : null}

      {list.map((address) => (
        <View
          key={address.id}
          className="card"
          style={{ marginBlockStart: '20px' }}
          onClick={() => choose(address)}
        >
          <View className="row row--between">
            <Text className="strong">
              {address.nativeName || '收件人'} · {address.phone}
            </Text>
            {address.isDefault ? <Text className="badge badge--success">默认</Text> : null}
          </View>
          <Text style={{ display: 'block', marginBlockStart: '8px' }}>{addressHeadline(address)}</Text>
          <Text className="muted">{addressRegion(address)}</Text>
          <View className="row" style={{ marginBlockStart: '16px' }}>
            <Text
              className="link tiny"
              onClick={(event) => {
                event.stopPropagation()
                void Taro.navigateTo({
                  url: `/subpackages/trade/address-edit/index?id=${encodeURIComponent(address.id)}`,
                })
              }}
            >
              编辑
            </Text>
            {!address.isDefault ? (
              <Text
                className="link tiny"
                onClick={(event) => {
                  event.stopPropagation()
                  void setDefault(address)
                }}
              >
                设为默认
              </Text>
            ) : null}
            <Text
              className="tiny"
              style={{ color: 'var(--color-danger)' }}
              onClick={(event) => {
                event.stopPropagation()
                void remove(address)
              }}
            >
              删除
            </Text>
          </View>
        </View>
      ))}

      <View
        className="btn btn--ghost"
        style={{ marginBlockStart: '24px' }}
        onClick={() => void Taro.navigateTo({ url: '/subpackages/trade/address-edit/index' })}
      >
        <Text>新增收货地址</Text>
      </View>
    </View>
  )
}
