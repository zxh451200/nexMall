import { View, Text, Image as TaroImage } from '@tarojs/components'
import { Button as TaroifyButton } from '@taroify/core'
import type { PropsWithChildren } from 'react'

import { absoluteUrl, variantUrl } from '@/lib/cover'
import { formatMoney } from '@/lib/money'

export function Money({
  minor,
  currency,
  expert,
  className = '',
}: {
  minor: number
  currency: string
  expert: number
  className?: string
}) {
  return <Text className={`money ${className}`.trim()}>{formatMoney(minor, currency, expert)}</Text>
}

export function Page({ children, className = '' }: PropsWithChildren<{ className?: string }>) {
  return <View className={`page ${className}`.trim()}>{children}</View>
}

export function Section({
  title,
  extra,
  onExtra,
  children,
}: PropsWithChildren<{
  title: string
  extra?: string
  onExtra?: () => void
}>) {
  return (
    <View className="section">
      <View className="section__head">
        <Text className="section__title">{title}</Text>
        {extra ? (
          <Text className="section__more" onClick={onExtra}>
            {extra}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  )
}

export function Empty({ text = '暂无内容', children }: PropsWithChildren<{ text?: string }>) {
  return (
    <View className="empty">
      <Text>{text}</Text>
      {children}
    </View>
  )
}

export function Loading({ text = '加载中…' }: { text?: string }) {
  return (
    <View className="loading">
      <Text>{text}</Text>
    </View>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View className="empty">
      <Text>{message}</Text>
      {onRetry ? (
        <View className="btn btn--ghost btn--small" style={{ margin: '24px auto 0', width: '200px' }} onClick={onRetry}>
          <Text>重试</Text>
        </View>
      ) : null}
    </View>
  )
}

export function QtyStepper({
  value,
  min = 1,
  max = 99,
  disabled = false,
  onChange,
}: {
  value: number
  min?: number
  max?: number
  disabled?: boolean
  onChange: (next: number) => void
}) {
  const minusDisabled = disabled || value <= min
  const plusDisabled = disabled || value >= max
  return (
    <View className="stepper">
      <View
        className={`stepper__btn ${minusDisabled ? 'stepper__btn--disabled' : ''}`}
        onClick={() => {
          if (!minusDisabled) onChange(value - 1)
        }}
      >
        <Text>−</Text>
      </View>
      <Text className="stepper__value">{value}</Text>
      <View
        className={`stepper__btn ${plusDisabled ? 'stepper__btn--disabled' : ''}`}
        onClick={() => {
          if (!plusDisabled) onChange(value + 1)
        }}
      >
        <Text>+</Text>
      </View>
    </View>
  )
}

export function StatusBadge({
  text,
  tone = 'muted',
}: {
  text: string
  tone?: 'muted' | 'success' | 'warning'
}) {
  const cls = tone === 'success' ? 'badge badge--success' : tone === 'warning' ? 'badge' : 'badge badge--muted'
  return <Text className={cls}>{text}</Text>
}

export function Cover({
  url,
  className,
  width = 640,
}: {
  url?: string
  className: string
  width?: number
}) {
  if (!url) return <View className={className} />
  // 微信 <image> 不渲染 SVG；演示封面是 SVG 时用品牌色块兜底，避免整块空白。
  if (/\.svg($|\?)/i.test(url)) {
    return (
      <View className={`${className} cover-fallback`}>
        <Text className="cover-fallback__label">NEXMALL</Text>
      </View>
    )
  }
  const src = absoluteUrl(variantUrl(url, width) ?? url) ?? url
  return <TaroImage className={className} src={src} mode="aspectFill" lazyLoad />
}

export function PrimaryButton({
  children,
  onClick,
  loading = false,
  disabled = false,
  block = true,
}: PropsWithChildren<{
  onClick?: () => void
  loading?: boolean
  disabled?: boolean
  block?: boolean
}>) {
  return (
    <TaroifyButton
      block={block}
      color="primary"
      loading={loading}
      disabled={disabled}
      onClick={() => onClick?.()}
    >
      {children}
    </TaroifyButton>
  )
}
