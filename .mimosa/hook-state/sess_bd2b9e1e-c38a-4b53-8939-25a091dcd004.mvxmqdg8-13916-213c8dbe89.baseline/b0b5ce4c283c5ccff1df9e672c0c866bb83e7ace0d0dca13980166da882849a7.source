import { ArrowUpRight, Award, Sparkles } from 'lucide-react'

import { Money } from '@/components/money'
import { useI18n, type Locale } from '@/i18n'
import { MARKET_CURRENCY } from '@/lib/countries'
import { useMarket } from '@/lib/market'
import { useTierQuery } from '@/lib/member'
import { formatMoney } from '@/lib/money'

/** 等级接口不带币种时按两位小数展示（与 USD 等主流币种一致）。 */
const DEFAULT_EXPERT = 2

/**
 * discountBp 是基点：500 → 5.0%。
 * 用 percent 样式交给 Intl 输出，ar-SA 会得到阿拉伯-印度数字与本地百分号；
 * 固定 1 位小数满足「保留 1 位」的展示约定。
 */
function formatDiscount(bp: number, locale: Locale): string {
  const basisPoints = Number.isFinite(bp) && bp > 0 ? bp : 0
  const ratio = basisPoints / 10000
  try {
    return new Intl.NumberFormat(locale, {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(ratio)
  } catch {
    return `${(ratio * 100).toFixed(1)}%`
  }
}

/**
 * 账户页的会员等级卡。
 *
 * 等级是增强信息：接口未上线（404）、请求失败、未登录或返回空档位时整块不渲染，
 * 不留错误条也不占位，避免把「后端还没上线」暴露成页面的失败态。
 *
 * 升级提示不用进度条：后端只给下一档门槛（nextAtMinor），没给当前档门槛，
 * 硬凑分母就是编数据；改为直接告诉用户还差多少（nextAtMinor - spendMinor）。
 */
export function TierCard() {
  const { t, locale } = useI18n()
  const market = useMarket()
  const tierQuery = useTierQuery()
  const tier = tierQuery.data

  if (!tier || (!tier.code && !tier.name)) return null

  const currency = tier.currency ?? MARKET_CURRENCY[market]
  const expert = tier.currencyExpert ?? DEFAULT_EXPERT
  const nextCode = tier.nextCode.trim()
  const remainingMinor = tier.nextAtMinor - tier.spendMinor

  let nextHint: string
  if (!nextCode) {
    nextHint = t('tier.highest')
  } else if (remainingMinor > 0) {
    nextHint = t('tier.toNext', {
      amount: formatMoney(remainingMinor, currency, expert, locale),
      next: nextCode,
    })
  } else {
    // 累计已够但档位还没刷新（下一单结算后升级）：只说下一档，不报「再消费 0」。
    nextHint = t('tier.next', { next: nextCode })
  }

  return (
    <section className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Award className="h-4 w-4 text-primary" aria-hidden="true" />
            {t('tier.title')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('tier.subtitle')}</p>
        </div>
        {tier.code ? (
          <span className="inline-flex shrink-0 items-center rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-primary">
            <bdi>{tier.code}</bdi>
          </span>
        ) : null}
      </div>

      <div className="mt-4">
        <p className="text-xs text-muted-foreground">{t('tier.current')}</p>
        <p className="mt-1 text-xl font-semibold tracking-tight md:text-2xl">
          <bdi>{tier.name || tier.code}</bdi>
        </p>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <dt className="text-xs text-muted-foreground">{t('tier.discount')}</dt>
          <dd className="mt-1 text-2xl font-semibold text-primary">
            <bdi>{formatDiscount(tier.discountBp, locale)}</bdi>
          </dd>
        </div>
        <div className="rounded-2xl border border-border bg-background/70 p-4">
          <dt className="text-xs text-muted-foreground">{t('tier.spend')}</dt>
          <dd className="mt-1 text-lg font-semibold">
            <Money
              minor={tier.spendMinor}
              currency={currency}
              expert={expert}
              className="tabular-nums"
            />
          </dd>
        </div>
      </dl>

      <p className="mt-4 flex items-start gap-1.5 rounded-2xl bg-muted/60 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
        {nextCode ? (
          <ArrowUpRight
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary rtl:-scale-x-100"
            aria-hidden="true"
          />
        ) : (
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        )}
        <bdi className="min-w-0 font-medium text-foreground">{nextHint}</bdi>
      </p>
    </section>
  )
}
