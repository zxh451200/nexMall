/**
 * 飞入购物车（京东最标志性交互）：
 * 从加购按钮位置克隆一张 60px 商品小图，沿二次贝塞尔曲线（rAF 逐帧插值，600ms）
 * 飞向右上角购物车图标（#mpc-cart-anchor），途中缩小 + 淡出；到达后由调用方
 * 执行 addToCart + pulseCart（角标 +1 并弹跳）。不依赖任何动画库。
 */

export interface FlyOptions {
  /** 商品照片 URL（无照片时可传 undefined，回退红色圆点球） */
  photo?: string
  /** 起点元素（加购按钮） */
  fromEl: HTMLElement
}

const DURATION = 600
const SIZE = 60

/** 二次贝塞尔：P(t) = (1-t)²P0 + 2(1-t)t P1 + t²P2 */
function bezier(p0: number, p1: number, p2: number, t: number): number {
  const it = 1 - t
  return it * it * p0 + 2 * it * t * p1 + t * t * p2
}

export function flyToCart({ photo, fromEl }: FlyOptions, onArrive?: () => void): void {
  const from = fromEl.getBoundingClientRect()
  const target = document.getElementById('mpc-cart-anchor')?.getBoundingClientRect()

  const x0 = from.left + from.width / 2 - SIZE / 2
  const y0 = from.top + from.height / 2 - SIZE / 2
  // 落点：购物车图标中心；找不到锚点时退化为视口右上角
  const x2 = target ? target.left + target.width / 2 - SIZE / 2 : window.innerWidth - SIZE - 24
  const y2 = target ? target.top + target.height / 2 - SIZE / 2 : 24
  // 控制点：起终点中点上方抬起，形成「抛物线」弧度
  const x1 = (x0 + x2) / 2
  const y1 = Math.min(y0, y2) - 180

  const img = document.createElement('img')
  if (photo) {
    img.src = photo
  } else {
    // 无照片时用 data-uri 红色圆片占位，保持动画一致
    img.src =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><circle cx="30" cy="30" r="28" fill="#e1251b"/></svg>')
  }
  img.alt = ''
  img.className = 'mpc-fly-img'
  img.style.left = `${x0}px`
  img.style.top = `${y0}px`
  img.style.width = `${SIZE}px`
  img.style.height = `${SIZE}px`
  document.body.appendChild(img)

  const start = performance.now()
  let lastOpacity = 1

  const step = (now: number) => {
    const t = Math.min(1, (now - start) / DURATION)
    // ease-out：前快后慢，更接近京东手感
    const te = 1 - Math.pow(1 - t, 2)
    const x = bezier(x0, x1, x2, te)
    const y = bezier(y0, y1, y2, te)
    const scale = 1 - 0.65 * te
    // 透明度前 70% 保持，后 30% 淡出
    lastOpacity = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3
    img.style.transform = `translate(${x - x0}px, ${y - y0}px) scale(${scale})`
    img.style.opacity = String(lastOpacity)
    if (t < 1) {
      requestAnimationFrame(step)
    } else {
      img.remove()
      onArrive?.()
    }
  }
  requestAnimationFrame(step)
}

/** 取商品飞行动画用的照片（第一张真实照片；无则 undefined） */
export function productPhoto(product: { photos?: string[] }): string | undefined {
  return product.photos?.[0]
}
