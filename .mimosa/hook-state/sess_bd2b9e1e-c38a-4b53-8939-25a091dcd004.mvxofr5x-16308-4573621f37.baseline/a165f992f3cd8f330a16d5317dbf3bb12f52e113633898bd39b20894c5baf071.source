import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'mall-search-history'
const MAX_ITEMS = 10
const EMPTY: readonly string[] = []

function read(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter((value): value is string => typeof value === 'string' && value.trim() !== '').slice(0, MAX_ITEMS)
  } catch {
    return []
  }
}

let items: string[] = read()
const listeners = new Set<() => void>()

function write(next: string[]): void {
  items = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // localStorage 不可用时只保留内存态
  }
  listeners.forEach((listener) => listener())
}

export function getSearchHistory(): readonly string[] {
  return items
}

/** 记一次搜索：同词提到最前，最多留 10 条。 */
export function pushSearchHistory(term: string): void {
  const value = term.trim()
  if (!value) return
  write([value, ...items.filter((item) => item !== value)].slice(0, MAX_ITEMS))
}

export function removeSearchHistory(term: string): void {
  write(items.filter((item) => item !== term))
}

export function clearSearchHistory(): void {
  write([])
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSearchHistory(): readonly string[] {
  return useSyncExternalStore(subscribe, getSearchHistory, () => EMPTY)
}
