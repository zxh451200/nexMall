import { useSyncExternalStore } from 'react'

/**
 * 迷你购物袋抽屉的开关状态：放在模块级，让顶栏、商品详情页加购成功回调
 * 都能在不穿 props 的情况下唤起同一个抽屉。
 */
let open = false
const listeners = new Set<() => void>()

function emit(): void {
  listeners.forEach((listener) => listener())
}

export function isMiniCartOpen(): boolean {
  return open
}

export function openMiniCart(): void {
  if (open) return
  open = true
  emit()
}

export function closeMiniCart(): void {
  if (!open) return
  open = false
  emit()
}

export function toggleMiniCart(): void {
  open = !open
  emit()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useMiniCartOpen(): boolean {
  return useSyncExternalStore(subscribe, isMiniCartOpen, () => false)
}
