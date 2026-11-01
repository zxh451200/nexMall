/**
 * 页脚：自拟版权与服务条款占位（纯展示）。
 */
import { useTranslation } from 'react-i18next'
import { useStore } from '../store'

export function SiteFooter() {
  const { t } = useTranslation()
  const store = useStore()

  const cols: { title: string; items: string[] }[] = [
    { title: t('mallPc.footer.guide'), items: [t('mallPc.footer.g1'), t('mallPc.footer.g2'), t('mallPc.footer.g3')] },
    { title: t('mallPc.footer.service'), items: [t('mallPc.footer.s1'), t('mallPc.footer.s2'), t('mallPc.footer.s3')] },
    { title: t('mallPc.footer.about'), items: [t('mallPc.footer.a1'), t('mallPc.footer.a2'), t('mallPc.footer.a3')] },
  ]

  return (
    <footer className="mt-8 border-t bg-background">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {cols.map((c) => (
            <div key={c.title}>
              <p className="mb-2 text-sm font-semibold">{c.title}</p>
              <ul className="space-y-1.5">
                {c.items.map((item) => (
                  <li key={item}>
                    <button type="button" onClick={() => store.showToast('mallPc.toast.demoOnly')} className="text-xs text-muted-foreground transition hover:text-[var(--mpc-red)]">
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="mb-2 text-sm font-semibold">{t('mallPc.footer.contact')}</p>
            <p className="text-xs leading-5 text-muted-foreground">{t('mallPc.footer.hotline')}</p>
            <p className="text-xs leading-5 text-muted-foreground">{t('mallPc.footer.hours')}</p>
          </div>
        </div>
        <div className="mt-8 border-t pt-5 text-center text-xs leading-5 text-muted-foreground">
          <p>{t('mallPc.footer.links')}</p>
          <p className="mt-1">{t('mallPc.footer.copyright')}</p>
        </div>
      </div>
    </footer>
  )
}
