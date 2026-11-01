import { useEffect, useState } from 'react'
import { House, MapPinned, Smartphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'

// 星选优选品牌风格 404：自绘 SVG 迷路包裹 + 渐变大字 + 倒计时自动回首页
export default function NotFoundPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [left, setLeft] = useState(5)

  useEffect(() => {
    const timer = setInterval(() => setLeft((n) => (n <= 1 ? 0 : n - 1)), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (left === 0) navigate('/', { replace: true })
  }, [left, navigate])

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 p-6 text-center">
      {/* 404 大字：语义 token 渐变 */}
      <h1 className="bg-gradient-to-br from-chart-1 via-chart-3 to-chart-5 bg-clip-text text-7xl font-black tabular-nums text-transparent md:text-8xl">
        404
      </h1>

      {/* 自绘迷路的包裹 */}
      <svg viewBox="0 0 200 160" className="h-36 w-48 md:h-44 md:w-56" role="img" aria-label={t('nf.aria')}>
        {/* 地面 */}
        <ellipse cx="100" cy="138" rx="72" ry="10" className="fill-muted" />
        {/* 包裹箱体 */}
        <rect x="58" y="62" width="84" height="66" rx="8" className="fill-chart-4" />
        <rect x="58" y="62" width="84" height="18" rx="8" className="fill-chart-4/70" />
        {/* 胶带 */}
        <rect x="94" y="62" width="12" height="66" className="fill-chart-5/60" />
        {/* 眼睛（左右张望动画） */}
        <g className="animate-pulse">
          <circle cx="82" cy="100" r="5" className="fill-foreground" />
          <circle cx="118" cy="100" r="5" className="fill-foreground" />
        </g>
        {/* 嘴（茫然波浪线） */}
        <path d="M88 114 Q94 110 100 114 T112 114" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-foreground/70" />
        {/* 汗滴 */}
        <path d="M148 78 q6 10 0 14 q-6 -4 0 -14" className="fill-chart-1/70">
          <animate attributeName="opacity" values="1;0.2;1" dur="1.6s" repeatCount="indefinite" />
        </path>
        {/* 问号 */}
        <text x="42" y="52" fontSize="26" fontWeight="bold" className="fill-chart-3">
          ?
        </text>
        <text x="146" y="44" fontSize="20" fontWeight="bold" className="fill-chart-2">
          ?
        </text>
      </svg>

      <div className="space-y-2">
        <p className="text-xl font-bold text-foreground">{t('nf.title')}</p>
        <p className="text-sm text-muted-foreground">{t('nf.desc')}</p>
      </div>

      {/* 动作区：触控区域 ≥44px，移动优先 */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-transform hover:scale-105"
        >
          <House className="h-4 w-4" />
          {t('nf.home')}
        </Link>
        <Link
          to="/mall-pc"
          className="inline-flex h-11 items-center gap-2 rounded-md border bg-background px-5 text-sm font-medium text-foreground transition-transform hover:scale-105"
        >
          <MapPinned className="h-4 w-4" />
          {t('nf.mallPc')}
        </Link>
        <Link
          to="/mall-mp"
          className="inline-flex h-11 items-center gap-2 rounded-md border bg-background px-5 text-sm font-medium text-foreground transition-transform hover:scale-105"
        >
          <Smartphone className="h-4 w-4" />
          {t('nf.mallMp')}
        </Link>
      </div>

      <p className="text-xs text-muted-foreground">
        {left > 0 ? t('nf.countdown', { n: left }) : t('nf.countdownDone')}
      </p>
      <a
        href="/store.html"
        className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        {t('nf.store')}
      </a>
    </div>
  )
}
