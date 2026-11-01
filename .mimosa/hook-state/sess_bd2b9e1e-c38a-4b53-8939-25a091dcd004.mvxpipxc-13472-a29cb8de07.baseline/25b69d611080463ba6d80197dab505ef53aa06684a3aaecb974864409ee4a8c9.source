import { useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'

import { PrimaryButton } from '@/components/ui'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { isWeapp } from '@/services/platform'
import { signInWithEmail, signInWithWechat, signUpWithEmail, useSession } from '@/stores/session'

type Mode = 'login' | 'register'

function finish(redirect?: string): void {
  if (redirect) {
    const url = decodeURIComponent(redirect)
    if (url.startsWith('/')) {
      void Taro.redirectTo({ url })
      return
    }
  }
  const pages = Taro.getCurrentPages()
  if (pages.length > 1) void Taro.navigateBack()
  else void Taro.switchTab({ url: '/pages/home/index' })
}

export default function LoginPage() {
  const busy = useSession((state) => state.busy)
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setTitle('登录')
  }, [])

  const current = Taro.getCurrentInstance()
  const redirect = current?.router?.params?.redirect

  const submit = async () => {
    setError('')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError('请输入有效邮箱')
      return
    }
    if (password.length < 8) {
      setError('密码至少 8 位')
      return
    }
    try {
      if (mode === 'register') {
        await signUpWithEmail({ email, password, nickname })
        toast('注册成功', 'success')
      } else {
        await signInWithEmail(email, password)
        toast('登录成功', 'success')
      }
      finish(redirect)
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败')
      toastError(err)
    }
  }

  return (
    <View className="page">
      <View style={{ padding: '24px 0 8px' }}>
        <Text style={{ fontSize: '40px', fontWeight: 600 }}>NexMall</Text>
        <View>
          <Text className="muted">
            {mode === 'login' ? '登录后同步购物车、订单与卡包' : '注册一个新账号'}
          </Text>
        </View>
      </View>

      {isWeapp() ? (
        <View style={{ marginBlockStart: '24px' }}>
          <PrimaryButton
            loading={busy}
            onClick={async () => {
              setError('')
              const ok = await signInWithWechat()
              if (!ok) {
                toast('微信登录未配置或失败，请使用邮箱登录')
                return
              }
              finish(redirect)
            }}
          >
            微信一键登录
          </PrimaryButton>
        </View>
      ) : null}

      <View className="card" style={{ marginBlockStart: '24px' }}>
        <View className="field">
          <Text className="label">邮箱</Text>
          <Input
            className="input"
            value={email}
            placeholder="you@example.com"
            type="text"
            onInput={(event) => setEmail(event.detail.value)}
          />
        </View>
        <View className="field">
          <Text className="label">密码</Text>
          <Input
            className="input"
            value={password}
            placeholder="至少 8 位"
            password
            onInput={(event) => setPassword(event.detail.value)}
          />
        </View>
        {mode === 'register' ? (
          <View className="field">
            <Text className="label">昵称（可选）</Text>
            <Input
              className="input"
              value={nickname}
              placeholder="用于订单与评价展示"
              onInput={(event) => setNickname(event.detail.value)}
            />
          </View>
        ) : null}

        {error ? (
          <View className="notice" style={{ marginBlockStart: '20px' }}>
            <Text>{error}</Text>
          </View>
        ) : null}

        <View className="form-actions">
          <PrimaryButton loading={busy} onClick={() => void submit()}>
            {mode === 'login' ? '登录' : '注册并登录'}
          </PrimaryButton>
        </View>

        <View className="row" style={{ justifyContent: 'center', paddingBlockStart: '24px' }}>
          <Text className="muted">
            {mode === 'login' ? '还没有账号？' : '已有账号？'}
          </Text>
          <Text
            className="link"
            onClick={() => {
              setError('')
              setMode(mode === 'login' ? 'register' : 'login')
            }}
          >
            {mode === 'login' ? '立即注册' : '去登录'}
          </Text>
        </View>

        <View className="row" style={{ justifyContent: 'center', paddingBlockStart: '16px', gap: '16px' }}>
          <Text
            className="link"
            onClick={() => void Taro.navigateTo({ url: '/subpackages/member/forgot/index' })}
          >
            忘记密码
          </Text>
          <Text className="muted">·</Text>
          <Text
            className="link"
            onClick={() => void Taro.navigateTo({ url: '/subpackages/trade/lookup/index' })}
          >
            游客订单查询
          </Text>
        </View>
      </View>

      <View className="notice" style={{ marginBlockStart: '24px' }}>
        <Text>
          微信小程序内首次进入会自动用 wx.login 静默建档；邮箱登录用于 H5 端与账号找回。
          继续即表示同意《服务条款》与《隐私政策》。
        </Text>
      </View>
    </View>
  )
}
