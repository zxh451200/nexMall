/**
 * 页脚（京东式）：
 * 顶部服务承诺横幅（正品保障/极速发货/七天无理由/轻松退换/贴心服务，图标+短语）；
 * 中部多列链接（购物指南/配送方式/支付方式/售后服务/特色服务，列标题 14px 深色，链接 12px 灰）；
 * 底部版权占位文案。
 */
import { useTranslation } from 'react-i18next'
import { HeartHandshake, PackageCheck, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { useStore } from '../store'

const PROMISES = [
  { key: 'mallPc.footer.fp1', icon: ShieldCheck },
  { key: 'mallPc.footer.fp2', icon: Truck },
  { key: 'mallPc.footer.fp3', icon: RotateCcw },
  { key: 'mallPc.footer.fp4', icon: PackageCheck },
  { key: 'mallPc.footer.fp5', icon: HeartHandshake },
] as const

export function SiteFooter() {
  const { t } = useTranslation()
  const store = useStore()

  const cols: { title: string; items: string[] }[] = [
    { title: t('mallPc.footer.guide'), items: [t('mallPc.footer.g1'), t('mallPc.footer.g2'), t('mallPc.footer.g3')] },
    { title: t('mallPc.footer.delivery'), items: [t('mallPc.footer.d1'), t('mallPc.footer.d2'), t('mallPc.footer.d3')] },
    { title: t('mallPc.footer.pay'), items: [t('mallPc.footer.pay1'), t('mallPc.footer.pay2'), t('mallPc.footer.pay3')] },
    { title: t('mallPc.footer.service'), items: [t('mallPc.footer.s1'), t('mallPc.footer.s2'), t('mallPc.footer.s3')] },
    { title: t('mallPc.footer.feature'), items: [t('mallPc.footer.ts1'), t('mallPc.footer.ts2'), t('mallPc.footer.ts3')] },
  ]

  return (
    <footer className="mt-6">
      {/* 服务承诺横幅 */}
      <div className="border-y border-[var(--mpc-line)] bg-white">
        <div className="mpc-container flex flex-wrap items-center justify-around gap-y-3 px-2 py-4">
          {PROMISES.map(({ key, icon: Icon }) => (
            <div key={key} className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-full bg-[var(--mpc-red-soft)] text-[var(--mpc-red)]">
                <Icon className="size-[18px]" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium">{t(key)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 多列链接 */}
      <div className="bg-white">
        <div className="mpc-container grid grid-cols-2 gap-x-6 gap-y-6 px-2 py-7 md:grid-cols-3 lg:grid-cols-6">
          {cols.map((c) => (
            <div key={c.title}>
              <p className="mb-2 text-sm font-semibold text-foreground">{c.title}</p>
              <ul className="space-y-1.5">
                {c.items.map((item) => (
                  <li key={item}>
                    <button type="button" onClick={() => store.showToast('mallPc.toast.demoOnly')} className="text-xs text-muted-foreground transition-colors hover:text-[var(--mpc-red)]">
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">{t('mallPc.footer.contact')}</p>
            <p className="text-xs leading-5 text-muted-foreground">{t('mallPc.footer.hotline')}</p>
            <p className="text-xs leading-5 text-muted-foreground">{t('mallPc.footer.hours')}</p>
          </div>
        </div>
      </div>

      {/* 底部版权 */}
      <div className="border-t border-[var(--mpc-line)] bg-white">
        <div className="mpc-container px-2 py-4 text-center text-xs leading-5 text-muted-foreground">
          <p>{t('mallPc.footer.links')}</p>
          <p className="mt-1">{t('mallPc.footer.copyright')}</p>
        </div>
      </div>
    </footer>
  )
}
