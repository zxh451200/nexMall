/* NexMall service worker：只缓存静态资源，绝不缓存 HTML / 导航响应。 */
const CACHE_NAME = 'nexmall-static-v1'
const CACHE_PREFIX = 'nexmall-'
const ASSET_PREFIX = '/assets/'
const FONT_PREFIX = '/fonts/'

function isCacheable(request, url) {
  if (request.destination === 'font') return true
  return url.pathname.startsWith(ASSET_PREFIX) || url.pathname.startsWith(FONT_PREFIX)
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME)
  const hit = await cache.match(request)
  if (hit) return hit

  const response = await fetch(request)
  // 只落盘成功响应，避免把错误页写进缓存（跨域请求已在入口过滤）。
  if (response.ok) {
    await cache.put(request, response.clone())
  }
  return response
}

async function networkFirstNavigation(request) {
  try {
    // 导航始终回源，HTML 不进入 Service Worker 缓存。
    return await fetch(request)
  } catch {
    return new Response(
      '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>NexMall · Offline</title>' +
        '<body style="font-family:system-ui,sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;background:#fbf8f4;color:#1a1c22">' +
        '<main style="text-align:center;padding:24px">' +
        '<h1 style="font-size:20px">NexMall</h1>' +
        '<p>当前处于离线状态，恢复网络后刷新即可。</p>' +
        '<p lang="en">You are offline. Refresh once the network is back.</p>' +
        '<p lang="ar" dir="rtl">أنت غير متصل بالإنترنت. حدّث الصفحة بعد عودة الشبكة.</p>' +
        '</main></body></html>',
      {
        status: 503,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      },
    )
  }
}

self.addEventListener('install', () => {
  // 不预缓存 HTML；静态资源在首次请求时按需入缓存。
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // 导航：network-first，失败给离线提示，不缓存任何 HTML。
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request))
    return
  }

  if (!isCacheable(request, url)) return

  event.respondWith(cacheFirst(request))
})
