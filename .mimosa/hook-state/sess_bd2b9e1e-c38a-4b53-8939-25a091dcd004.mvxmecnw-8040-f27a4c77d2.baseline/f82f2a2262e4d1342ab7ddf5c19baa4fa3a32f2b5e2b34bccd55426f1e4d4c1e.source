import { useQuery } from '@tanstack/react-query'
import { api } from '@/framework/request/http'
import type { PluginInfo } from '@/framework/modules/plugin/api'

const KEY = ['plugins', 'list'] as const

/** 后端 /plugins 返回 { list }；兼容早期直接返回数组的形态。 */
export function usePlugins() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const res = await api.get<PluginInfo[] | { list: PluginInfo[] }>('/plugins')
      return Array.isArray(res) ? res : res.list ?? []
    },
  })
}
