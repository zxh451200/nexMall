import { useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import EnvelopOutlined from '@taroify/icons/EnvelopOutlined'

import { PrimaryButton } from '@/components/ui'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { verifyEmail } from '@/services/auth'
import { refreshMember } from '@/stores/session'

export default function VerifyEmailPage() {
  const router = useRouter()
  const [token, setToken] = useState(router.params.token || '')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    setTitle('验证邮箱')
  }, [])

  const submit = async () => {
    if (!token.trim()) {
      toast('请填写邮件里的验证令牌')
      return
    }
    setBusy(true)
    try {
      await verifyEmail(token.trim())
      await refreshMember()
      setDone(true)
      toast('邮箱已验证', 'success')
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
          <EnvelopOutlined size={22} style={{ color: 'var(--color-primary)' }} />
          <Text className="strong">验证邮箱</Text>
        </View>
        <Text className="muted tiny" style={{ display: 'block', marginBlockStart: '8px' }}>
          如果邮件里的链接打不开，可以把链接中的 token 粘贴到这里完成验证。
        </Text>
        <View className="field" style={{ marginBlockStart: '16px' }}>
          <Text className="label">验证令牌</Text>
          <Input
            className="input"
            value={token}
            placeholder="邮件链接中的 token"
            onInput={(event) => setToken(event.detail.value)}
          />
        </View>
        {done ? (
          <View className="notice" style={{ marginBlockStart: '20px' }}>
            <Text>邮箱已验证，可以返回账号设置。</Text>
          </View>
        ) : (
          <View className="form-actions">
            <PrimaryButton loading={busy} disabled={busy} onClick={() => void submit()}>
              验证邮箱
            </PrimaryButton>
          </View>
        )}
      </View>
      <View
        className="btn btn--ghost"
        style={{ marginBlockStart: '24px' }}
        onClick={() => void Taro.navigateBack()}
      >
        <Text>返回</Text>
      </View>
    </View>
  )
}
