export const CART_ANCHOR_ID = 'cart-anchor'

const FLY_DURATION = 620

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** 加购成功后让角标弹一下；即使关闭动效也要给出反馈。 */
function bumpBadge(target: HTMLElement | null): void {
  if (!target) return
  target.classList.remove('cart-bump')
  // 强制回流，否则连续加购时同一个动画不会重放
  void target.offsetWidth
  target.classList.add('cart-bump')
}

/**
 * 加购飞入动画：把来源元素（商品图）克隆成一层固定定位的浮层，
 * 沿贝塞尔缓动飞向顶栏购物袋图标后销毁。来源缺失或系统要求减少动效时只弹角标。
 */
export function flyToCart(source: HTMLElement | null, imageUrl?: string): void {
  const target = document.getElementById(CART_ANCHOR_ID)
  bumpBadge(target)
  if (!source || !target || prefersReducedMotion()) return

  const from = source.getBoundingClientRect()
  const to = target.getBoundingClientRect()
  if (from.width < 8 || from.height < 8 || to.width < 4) return

  const ghost = document.createElement('div')
  ghost.setAttribute('aria-hidden', 'true')
  ghost.style.position = 'fixed'
  ghost.style.left = `${from.left}px`
  ghost.style.top = `${from.top}px`
  ghost.style.width = `${from.width}px`
  ghost.style.height = `${from.height}px`
  ghost.style.zIndex = "90"
  ghost.style.pointerEvents = 'none'
  ghost.style.overflow = 'hidden'

  if (imageUrl) {
    const img = document.createElement('img')
    img.src = imageUrl
    img.alt = ''
    img.style.width = '100%'
    img.style.height = '100%'
    img.style.objectFit = 'cover'
    ghost.appendChild(img)
  } else {
    ghost.style.backgroundColor = 'hsl(var(--primary) / 0.9)'
  }
  document.body.appendChild(ghost)

  const dx = to.left + to.width / 2 - (from.left + from.width / 2)
  const dy = to.top + to.height / 2 - (from.top + from.height / 2)
  const scale = Math.max(0.06, Math.min(1, to.width / from.width))

  const animation = ghost.animate(
    [
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      {
        transform: `translate3d(${dx * 0.55}px, ${dy * 0.4}px, 0) scale(${(1 + scale) / 2})`,
        opacity: 0.95,
        offset: 0.55,
      },
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`, opacity: 0.1 },
    ],
    { duration: FLY_DURATION, easing: 'cubic-bezier(0.32, 0.72, 0.24, 1)' },
  )
  const remove = () => ghost.remove()
  animation.onfinish = remove
  animation.oncancel = remove
}
