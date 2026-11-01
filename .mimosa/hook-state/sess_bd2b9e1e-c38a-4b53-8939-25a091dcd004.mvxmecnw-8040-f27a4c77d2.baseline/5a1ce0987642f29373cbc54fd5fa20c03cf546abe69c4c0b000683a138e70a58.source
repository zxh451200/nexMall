import { useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import Lock from '@taroify/icons/Lock'

import { PrimaryButton } from '@/components/ui'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { resetPassword } from '@/services/auth'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [token, setToken] = useState(router.params.token || '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setTitle('设置新密码')
  }, [])

  const submit = async () => {
    if (!token.trim()) {
      toast('请填写邮件里的一次性令牌')
      return
    }
    if (password.length < 8) {
      toast('密码至少 8 位')
      return
    }
    if (password !== confirm) {
      toast('两次输入的密码不一致')
      return
    }
    setBusy(true)
    try {
      await resetPassword(token.trim(), password)
      toast('密码已重置，请重新登录', 'success')
      setTimeout(() => void Taro.redirectTo({ url: '/pages/login/index' }), 800)
    } catch (error) {
      toastError(error)
      setBusy(false)
    }
  }

  return (
    <View className="page">
      <View className="card">
        <View className="row" style={{ gap: '10px' }}>
          <Lock size={22} style={{ color: 'var(--color-primary)' }} />
          <Text className="strong">设置新密码</Text>
        </View>
        <Text className="muted tiny" style={{ display: 'block', marginBlockStart: '8px' }}>粘贴邮件里的一次性令牌，设置新密码后所有旧登录立即失效。</Text>
        <View className="field" style={{ marginBlockStart: '16px' }}>
          <Text className="label">重置令牌</Text>
          <Input
            className="input"
            value={token}
            placeholder="邮件中的 token"
            onInput={(event) => setToken(event.detail.value)}
          />
        </View>
        <View className="field">
          <Text className="label">新密码</Text>
          <Input
            className="input"
            password
            value={password}
            placeholder="至少 8 位"
            onInput={(event) => setPassword(event.detail.value)}
          />
        </View>
        <View className="field">
          <Text className="label">确认新密码</Text>
          <Input
            className="input"
            password
            value={confirm}
            placeholder="再次输入"
            onInput={(event) => setConfirm(event.detail.value)}
          />
        </View>
        <View className="form-actions">
          <PrimaryButton loading={busy} disabled={busy} onClick={() => void submit()}>
            重置密码
          </PrimaryButton>
        </View>
      </View>
    </View>
  )
}
