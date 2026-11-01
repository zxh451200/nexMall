import { useCallback, useEffect, useState } from 'react'
import { Input, Picker, Switch, Text, Textarea, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'

import { Loading, PrimaryButton } from '@/components/ui'
import { emptyAddressInput } from '@/lib/address'
import { countryLabel, ensureCountry, FALLBACK_COUNTRIES, findCountry } from '@/lib/countries'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { createAddress, fetchAddresses, fetchCountries, updateAddress } from '@/services/member'
import type { AddressInput, CountryConfig } from '@/types/mall'

export default function AddressEditPage() {
  const router = useRouter()
  const id = router.params.id || ''
  const [form, setForm] = useState<AddressInput>(emptyAddressInput())
  const [countries, setCountries] = useState<CountryConfig[]>(FALLBACK_COUNTRIES)
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setTitle(id ? '编辑地址' : '新增地址')
    setLoading(true)
    try {
      const [remoteCountries, addresses] = await Promise.allSettled([
        fetchCountries(),
        id ? fetchAddresses() : Promise.resolve([]),
      ])
      const countryList = remoteCountries.status === 'fulfilled' && remoteCountries.value.length > 0
        ? remoteCountries.value
        : FALLBACK_COUNTRIES
      setCountries(ensureCountry(countryList, 'CN'))
      if (id && addresses.status === 'fulfilled') {
        const current = addresses.value.find((item) => item.id === id)
        if (current) {
          setForm({
            country: current.country || 'CN',
            region1: current.region1,
            region2: current.region2,
            locality: current.locality,
            postalCode: current.postalCode,
            street1: current.street1,
            street2: current.street2,
            freeText: current.freeText,
            phone: current.phone,
            nativeName: current.nativeName,
            isDefault: current.isDefault,
          })
        }
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const update = <K extends keyof AddressInput>(key: K, value: AddressInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const mode = findCountry(countries, form.country)?.mode || 'structured'
  const countryIndex = Math.max(0, countries.findIndex((item) => item.country === form.country))

  const save = async () => {
    if (!form.nativeName.trim()) {
      toast('请填写收件人')
      return
    }
    if (!form.phone.trim()) {
      toast('请填写联系电话')
      return
    }
    if (mode === 'free_text' && !form.freeText.trim()) {
      toast('请填写完整收货地址')
      return
    }
    if (mode === 'structured' && !form.street1.trim()) {
      toast('请填写街道地址')
      return
    }
    setSaving(true)
    try {
      if (id) await updateAddress(id, form)
      else await createAddress(form)
      toast('地址已保存', 'success')
      void Taro.navigateBack()
    } catch (error) {
      toastError(error)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <View className="page">
        <Loading />
      </View>
    )
  }

  return (
    <View className="page">
      <View className="card">
        <View className="field">
          <Text className="label">国家/地区</Text>
          <Picker
            mode="selector"
            range={countries.map((item) => countryLabel(item.country))}
            value={countryIndex}
            onChange={(event) => {
              const next = countries[Number(event.detail.value)]
              if (next) update('country', next.country)
            }}
          >
            <View className="input row row--between">
              <Text>{countryLabel(form.country)}</Text>
              <Text className="muted">›</Text>
            </View>
          </Picker>
        </View>

        <View className="field">
          <Text className="label">收件人</Text>
          <Input
            className="input"
            value={form.nativeName}
            placeholder="姓名"
            onInput={(event) => update('nativeName', event.detail.value)}
          />
        </View>

        <View className="field">
          <Text className="label">联系电话</Text>
          <Input
            className="input"
            value={form.phone}
            placeholder="+86 13800000000"
            onInput={(event) => update('phone', event.detail.value)}
          />
        </View>

        {mode === 'free_text' ? (
          <View className="field">
            <Text className="label">完整地址</Text>
            <Textarea
              className="input input--area"
              value={form.freeText}
              placeholder="国家、城市、街道与门牌号"
              maxlength={500}
              onInput={(event) => update('freeText', event.detail.value)}
            />
          </View>
        ) : (
          <View>
            <View className="field">
              <Text className="label">省/州</Text>
              <Input
                className="input"
                value={form.region1}
                placeholder="如 广东省"
                onInput={(event) => update('region1', event.detail.value)}
              />
            </View>
            <View className="field">
              <Text className="label">区/县</Text>
              <Input
                className="input"
                value={form.region2}
                placeholder="如 南山区"
                onInput={(event) => update('region2', event.detail.value)}
              />
            </View>
            <View className="field">
              <Text className="label">城市</Text>
              <Input
                className="input"
                value={form.locality}
                placeholder="如 深圳市"
                onInput={(event) => update('locality', event.detail.value)}
              />
            </View>
            <View className="field">
              <Text className="label">邮编</Text>
              <Input
                className="input"
                value={form.postalCode}
                placeholder="如 518000"
                onInput={(event) => update('postalCode', event.detail.value)}
              />
            </View>
            <View className="field">
              <Text className="label">街道地址</Text>
              <Input
                className="input"
                value={form.street1}
                placeholder="街道、门牌号"
                onInput={(event) => update('street1', event.detail.value)}
              />
            </View>
            <View className="field">
              <Text className="label">门牌/单元（可选）</Text>
              <Input
                className="input"
                value={form.street2}
                placeholder="楼栋、单元、房间号"
                onInput={(event) => update('street2', event.detail.value)}
              />
            </View>
          </View>
        )}

        <View className="field row row--between">
          <Text>设为默认地址</Text>
          <Switch
            checked={form.isDefault}
            color="#0f766e"
            onChange={(event) => update('isDefault', event.detail.value)}
          />
        </View>
      </View>

      <View className="form-actions">
        <PrimaryButton loading={saving} disabled={saving} onClick={() => void save()}>
          保存地址
        </PrimaryButton>
      </View>
    </View>
  )
}
