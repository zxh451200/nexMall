import { useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import Lock from '@taroify/icons/Lock'

import { PrimaryButton } from '@/components/ui'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { requestPasswordReset } from '@/services/auth'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setTitle('找回密码')
  }, [])

  const submit = async () => {
    if (!EMAIL_RE.test(email.trim())) {
      toast('请输入有效邮箱')
      return
    }
    setBusy(true)
    try {
      await requestPasswordReset(email.trim())
      setSent(true)
      toast('重置邮件已发送', 'success')
    } catch (error) {
      toastError(error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="page">
      <View className="card">
        <View className="row" style={{ gap: '10px' }}>
          <Lock size={22} style={{ color: 'var(--color-primary)' }} />
          <Text className="strong">找回密码</Text>
        </View>
        <Text className="muted tiny" style={{ display: 'block', marginBlockStart: '8px' }}>
          输入注册邮箱，我们会发送一次性重置链接。无论邮箱是否存在都返回相同结果，避免枚举账号。
        </Text>
        <View className="field" style={{ marginBlockStart: '16px' }}>
          <Text className="label">注册邮箱</Text>
          <Input
            className="input"
            type="text"
            value={email}
            placeholder="you@example.com"
            onInput={(event) => setEmail(event.detail.value)}
          />
        </View>
        <View className="form-actions">
          <PrimaryButton loading={busy} disabled={busy} onClick={() => void submit()}>
            发送重置邮件
          </PrimaryButton>
        </View>
      </View>

      {sent ? (
        <View className="card" style={{ marginBlockStart: '20px' }}>
          <Text className="strong">下一步</Text>
          <Text className="muted tiny">
            打开邮件里的重置链接，或在下面粘贴邮件中的一次性令牌。
          </Text>
          <View
            className="btn btn--ghost btn--small"
            style={{ marginBlockStart: '16px' }}
            onClick={() => void Taro.navigateTo({ url: '/subpackages/member/reset/index' })}
          >
            <Text>输入重置令牌</Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}
