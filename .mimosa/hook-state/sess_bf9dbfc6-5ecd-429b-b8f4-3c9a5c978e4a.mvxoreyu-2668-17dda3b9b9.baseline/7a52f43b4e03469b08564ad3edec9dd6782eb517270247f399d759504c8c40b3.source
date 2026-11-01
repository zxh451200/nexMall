import { useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import BalanceList from '@taroify/icons/BalanceList'
import Delete from '@taroify/icons/Delete'
import Description from '@taroify/icons/Description'
import InfoOutlined from '@taroify/icons/InfoOutlined'
import LocationOutlined from '@taroify/icons/LocationOutlined'
import ServiceOutlined from '@taroify/icons/ServiceOutlined'
import ShieldOutlined from '@taroify/icons/ShieldOutlined'

import { setTitle, confirm, toast, toastError } from '@/lib/feedback'
import { eraseMyAccount, exportMyData, sendPhoneCode, verifyPhone } from '@/services/member'
import { resendEmailVerification } from '@/services/auth'
import { MARKETS, setMarket, usePrefs } from '@/stores/prefs'
import { refreshMember, signOut, useSession } from '@/stores/session'

export default function SettingsPage() {
  const member = useSession((state) => state.member)
  const authenticated = useSession((state) => state.authenticated)
  const market = usePrefs((state) => state.market)
  const [busy, setBusy] = useState(false)
  const [phone, setPhone] = useState(member?.phone || '')
  const [code, setCode] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [phoneBusy, setPhoneBusy] = useState(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((current) => Math.max(0, current - 1)), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  useDidShow(() => {
    setTitle('账号与设置')
  })

  const resend = async () => {
    if (busy) return
    setBusy(true)
    try {
      await resendEmailVerification()
      toast('验证邮件已发送', 'success')
    } catch (error) {
      toastError(error)
    } finally {
      setBusy(false)
    }
  }

  const sendCode = async () => {
    if (phoneBusy || cooldown > 0) return
    if (!phone.trim()) {
      toast('请填写手机号')
      return
    }
    setPhoneBusy(true)
    try {
      const seconds = await sendPhoneCode(phone.trim())
      setCooldown(seconds || 60)
      toast('验证码已发送', 'success')
    } catch (error) {
      toastError(error)
    } finally {
      setPhoneBusy(false)
    }
  }

  const bindPhone = async () => {
    if (phoneBusy) return
    if (!phone.trim() || !code.trim()) {
      toast('请填写手机号与验证码')
      return
    }
    setPhoneBusy(true)
    try {
      await verifyPhone(phone.trim(), code.trim())
      await refreshMember()
      setCode('')
      toast('手机号已绑定', 'success')
    } catch (error) {
      toastError(error)
    } finally {
      setPhoneBusy(false)
    }
  }

  const exportData = async () => {
    if (busy) return
    setBusy(true)
    try {
      const data = await exportMyData()
      const text = JSON.stringify(data)
      if (text.length > 900000) {
        toast('数据较大，请登录网页版导出')
        return
      }
      await Taro.setClipboardData({ data: text })
      toast('数据已复制到剪贴板', 'success')
    } catch (error) {
      toastError(error)
    } finally {
      setBusy(false)
    }
  }

  const erase = async () => {
    if (busy) return
    const first = await confirm('注销后账号与个人数据不可恢复，确认继续？', '注销账号')
    if (!first) return
    const second = await confirm('最后确认：将删除会员账号、地址、卡包与评价署名，订单保留法定记录。', '再次确认')
    if (!second) return
    setBusy(true)
    try {
      await eraseMyAccount()
      await signOut()
      toast('账号已注销', 'success')
      void Taro.switchTab({ url: '/pages/home/index' })
    } catch (error) {
      toastError(error)
      setBusy(false)
    }
  }

  return (
    <View className="page">
      <View className="card">
        <View className="row row--between">
          <Text className="strong">账号</Text>
          {member?.emailVerified ? <Text className="badge badge--success">邮箱已验证</Text> : null}
        </View>
        <View style={{ marginBlockStart: '12px' }}>
          <Text>{member?.nickname || (authenticated ? '微信会员' : '未登录')}</Text>
        </View>
        <Text className="muted tiny">
          {member?.email || (authenticated ? '微信登录，未绑定邮箱' : '登录后可同步订单与卡包')}
        </Text>

        {authenticated && !member?.emailVerified && member?.email ? (
          <View style={{ marginBlockStart: '20px' }}>
            <View
              className={`btn btn--ghost btn--small ${busy ? 'btn--disabled' : ''}`}
              onClick={() => void resend()}
            >
              <Text>重新发送验证邮件</Text>
            </View>
            <Text
              className="link tiny"
              style={{ display: 'block', marginBlockStart: '12px' }}
              onClick={() => void Taro.navigateTo({ url: '/subpackages/member/verify-email/index' })}
            >
              已有验证令牌？去验证
            </Text>
          </View>
        ) : null}

        {!authenticated ? (
          <View
            className="btn btn--small"
            style={{ marginBlockStart: '20px' }}
            onClick={() => void Taro.navigateTo({ url: '/pages/login/index' })}
          >
            <Text>登录 / 注册</Text>
          </View>
        ) : null}
      </View>

      {authenticated ? (
        <View className="card" style={{ marginBlockStart: '20px' }}>
          <View className="row row--between">
            <Text className="strong">手机号</Text>
            {member?.phone ? <Text className="badge badge--success">已绑定</Text> : null}
          </View>
          <Text className="muted tiny">
            {member?.phone ? member.phone : '用于订单通知与账号找回；中国大陆手机号直接填 11 位。'}
          </Text>
          <View className="row" style={{ gap: '12px', marginBlockStart: '16px' }}>
            <Input
              className="input"
              style={{ flex: 1 }}
              type="text"
              value={phone}
              placeholder="手机号"
              onInput={(event) => setPhone(event.detail.value)}
            />
            <View
              className={`btn btn--ghost btn--small ${phoneBusy || cooldown > 0 ? 'btn--disabled' : ''}`}
              onClick={() => void sendCode()}
            >
              <Text>{cooldown > 0 ? `${cooldown}s 后重发` : '发送验证码'}</Text>
            </View>
          </View>
          <View className="row" style={{ gap: '12px', marginBlockStart: '12px' }}>
            <Input
              className="input"
              style={{ flex: 1 }}
              type="number"
              maxlength={6}
              value={code}
              placeholder="6 位验证码"
              onInput={(event) => setCode(event.detail.value)}
            />
            <View
              className={`btn btn--small ${phoneBusy ? 'btn--disabled' : ''}`}
              onClick={() => void bindPhone()}
            >
              <Text>确认绑定</Text>
            </View>
          </View>
        </View>
      ) : null}

      <View className="card" style={{ marginBlockStart: '20px' }}>
        <Text className="strong">购物市场</Text>
        <View className="chip-row" style={{ marginBlockStart: '16px' }}>
          {MARKETS.map((item) => (
            <Text
              key={item.code}
              className={`chip ${item.code === market ? 'chip--active' : ''}`}
              onClick={() => setMarket(item.code)}
            >
              {item.label} · {item.currency}
            </Text>
          ))}
        </View>
        <Text className="muted tiny">影响首页内容、报价币种与结算税费。</Text>
      </View>

      <View className="card" style={{ marginBlockStart: '20px' }}>
        <View
          className="list-cell"
          onClick={() => void Taro.navigateTo({ url: '/subpackages/trade/addresses/index' })}
        >
          <LocationOutlined size={20} style={{ color: 'var(--color-primary)', marginInlineEnd: '16px' }} />
          <Text className="grow">收货地址</Text>
          <Text className="muted">›</Text>
        </View>
        <View
          className="list-cell"
          onClick={() => void Taro.navigateTo({ url: '/subpackages/member/support/index' })}
        >
          <ServiceOutlined size={20} style={{ color: 'var(--color-primary)', marginInlineEnd: '16px' }} />
          <Text className="grow">联系客服</Text>
          <Text className="muted">›</Text>
        </View>
        <View
          className="list-cell"
          onClick={() => void Taro.navigateTo({ url: '/subpackages/content/legal/index?type=privacy' })}
        >
          <ShieldOutlined size={20} style={{ color: 'var(--color-primary)', marginInlineEnd: '16px' }} />
          <Text className="grow">隐私政策</Text>
          <Text className="muted">›</Text>
        </View>
        <View
          className="list-cell"
          onClick={() => void Taro.navigateTo({ url: '/subpackages/content/legal/index?type=terms' })}
        >
          <Description size={20} style={{ color: 'var(--color-primary)', marginInlineEnd: '16px' }} />
          <Text className="grow">服务条款</Text>
          <Text className="muted">›</Text>
        </View>
      </View>

      {authenticated ? (
        <View className="card" style={{ marginBlockStart: '20px' }}>
          <View className="list-cell" onClick={() => void exportData()}>
            <BalanceList size={20} style={{ color: 'var(--color-primary)', marginInlineEnd: '16px' }} />
            <Text className="grow">导出我的数据</Text>
            <Text className="muted">›</Text>
          </View>
          <View className="list-cell" onClick={() => void Taro.showModal({ title: '关于', content: 'NexMall 小程序 P0 · Taro 4.3.1', showCancel: false })}>
            <InfoOutlined size={20} style={{ color: 'var(--color-primary)', marginInlineEnd: '16px' }} />
            <Text className="grow">关于</Text>
            <Text className="muted">P0</Text>
          </View>
          <View className="list-cell" onClick={() => void erase()}>
            <Delete size={20} style={{ color: 'var(--color-danger)', marginInlineEnd: '16px' }} />
            <Text className="grow" style={{ color: 'var(--color-danger)' }}>注销账号</Text>
            <Text className="muted">›</Text>
          </View>
        </View>
      ) : null}

      {authenticated ? (
        <View
          className="btn btn--ghost"
          style={{ marginBlockStart: '24px' }}
          onClick={async () => {
            if (!(await confirm('确认退出当前账号？'))) return
            await signOut()
            toast('已退出登录', 'success')
            void Taro.switchTab({ url: '/pages/home/index' })
          }}
        >
          <Text>退出登录</Text>
        </View>
      ) : null}

      <Text className="muted tiny" style={{ display: 'block', textAlign: 'center', marginBlockStart: '32px' }}>
        NexMall mini-app · Taro 4.3.1
      </Text>
    </View>
  )
}
