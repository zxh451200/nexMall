import Taro from '@tarojs/taro'

import { errorMessage } from '@/services/request'

export function toast(title: string, icon: 'none' | 'success' | 'error' = 'none'): void {
  void Taro.showToast({ title, icon, duration: 1800 })
}

export function toastError(error: unknown): void {
  toast(errorMessage(error))
}

export async function confirm(content: string, title = '请确认'): Promise<boolean> {
  const res = await Taro.showModal({
    title,
    content,
    confirmText: '确定',
    cancelText: '取消',
  })
  return Boolean(res.confirm)
}

export function setTitle(title: string): void {
  void Taro.setNavigationBarTitle({ title })
}

export function navigate(url: string): void {
  void Taro.navigateTo({ url })
}

export function openTab(url: string): void {
  void Taro.switchTab({ url })
}
