/**
 * 顶部服务条（京东式，30px 高、浅灰底）：
 * 左侧「送货至」占位；右侧 12px 小链接一排（登录/注册/我的订单/我的会员/企业采购/
 * 客户服务/网站导航/手机商城/消息通知），分隔竖线，hover 变红；
 * 「我的会员」「客户服务」两项带 hover 下拉面板；登录后保留消息未读红点与详情弹层。
 */
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { MESSAGES } from '../data'
import { useStore } from '../store'
import { Modal } from './Modal'

function Caret() {
  return (
    <svg viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="m6 9 6 6 6-6" strokeLinecap="round" />
    </svg>
  )
}

/** 服务条小链接（含可选下拉面板） */
function TopLink({
  label,
  caret,
  onClick,
  children,
}: {
  label: string
  caret?: boolean
  onClick?: () => void
  children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  if (!children) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-[22px] items-center px-1.5 transition-colors hover:text-[var(--mpc-red)]"
      >
        {label}
        {caret && <Caret />}
      </button>
    )
  }
  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={onClick}
        aria-expanded={open}
        className="flex min-h-[22px] items-center px-1.5 transition-colors hover:text-[var(--mpc-red)]"
      >
        {label}
        {caret && <Caret />}
      </button>
      <div
        className={`mpc-pop absolute end-0 top-full z-50 w-40 border border-[var(--mpc-line)] bg-white py-1 shadow-lg ${open ? 'is-open' : ''}`}
        role="menu"
      >
        {children}
      </div>
    </div>
  )
}

export function TopBar() {
  const { t } = useTranslation()
  const store = useStore()
  const [msgOpenId, setMsgOpenId] = useState<string | null>(null)
  const [msgPanel, setMsgPanel] = useState(false)
  const openMsg = MESSAGES.find((m) => m.id === msgOpenId)

  const item = 'block w-full px-3 py-1.5 text-start text-xs leading-5 text-muted-foreground transition-colors hover:bg-[var(--mpc-red-soft)] hover:text-[var(--mpc-red)]'

  return (
    <div className="bg-[var(--mpc-topbar)] text-xs text-muted-foreground">
      <div className="mpc-container flex h-[30px] items-center justify-between px-2">
        {/* 左：送货至（详情页三级联动选择后文本同步更新） */}
        <span className="hidden min-w-0 truncate md:inline">
          {store.region ? `${t('mallPc.detail.deliverPrefix')}${store.region.p} · ${store.region.c} · ${store.region.d}` : t('mallPc.top.deliverTo')}
        </span>
        <span className="md:hidden">
          {store.region ? `${t('mallPc.detail.deliverPrefix')}${store.region.p} · ${store.region.c} · ${store.region.d}` : t('mallPc.top.deliverTo')}
        </span>

        {/* 右：服务链接一排 */}
        <div className="flex items-center">
          {store.loggedIn ? (
            <TopLink label={t('mallPc.user.name')}>
              <button type="button" className={item} onClick={store.logout}>
                {t('mallPc.top.logout')}
              </button>
              <button type="button" className={item} onClick={() => store.setCartOpen(true)}>
                {t('mallPc.top.cart')}
              </button>
              <button type="button" className={item} onClick={() => store.setFavOpen(true)}>
                {t('mallPc.top.favorites')}
              </button>
              <button type="button" className={item} onClick={store.openPlus}>
                {t('mallPc.top.plus')}
              </button>
            </TopLink>
          ) : (
            <>
              <button type="button" onClick={store.login} className="px-1.5 font-medium text-[var(--mpc-red)] transition-colors hover:text-[var(--mpc-red-dark)] hover:underline">
                {t('mallPc.top.login')}
              </button>
              <button type="button" onClick={store.login} className="px-1.5 transition-colors hover:text-[var(--mpc-red)] hover:underline">
                {t('mallPc.top.register')}
              </button>
            </>
          )}
          <span className="mpc-sep" aria-hidden="true" />
          <TopLink label={t('mallPc.top.orders')} onClick={() => store.showToast('mallPc.toast.demoOnly')} />
          <span className="mpc-sep" aria-hidden="true" />
          <TopLink label={t('mallPc.top.myVip')} caret>
            <button type="button" className={item} onClick={() => store.showToast('mallPc.toast.demoOnly')}>
              {t('mallPc.top.orders')}
            </button>
            <button type="button" className={item} onClick={() => store.setFavOpen(true)}>
              {t('mallPc.top.favorites')}
            </button>
            <button type="button" className={item} onClick={() => store.showToast('mallPc.toast.demoOnly')}>
              {t('mallPc.top.myCoupons')}
            </button>
            <button type="button" className={item} onClick={store.openPlus}>
              {t('mallPc.top.plus')}
            </button>
          </TopLink>
          <span className="mpc-sep" aria-hidden="true" />
          <TopLink label={t('mallPc.top.corp')} onClick={() => store.showToast('mallPc.toast.demoOnly')} />
          <span className="mpc-sep" aria-hidden="true" />
          <TopLink label={t('mallPc.top.service')} caret>
            <button type="button" className={item} onClick={() => store.showToast('mallPc.toast.demoOnly')}>
              {t('mallPc.top.help')}
            </button>
            <button type="button" className={item} onClick={() => store.showToast('mallPc.toast.demoOnly')}>
              {t('mallPc.top.onlineService')}
            </button>
            <button type="button" className={item} onClick={() => store.showToast('mallPc.toast.demoOnly')}>
              {t('mallPc.top.feedback')}
            </button>
            <button type="button" className={item} onClick={() => store.showToast('mallPc.toast.demoOnly')}>
              {t('mallPc.top.deliveryQuery')}
            </button>
          </TopLink>
          <span className="mpc-sep" aria-hidden="true" />
          <TopLink label={t('mallPc.top.sitemap')} onClick={() => store.showToast('mallPc.toast.demoOnly')} />
          <span className="mpc-sep" aria-hidden="true" />
          <TopLink label={t('mallPc.top.mobile')} onClick={() => store.showToast('mallPc.toast.demoOnly')} />

          {/* 消息通知：登录后显示，未读红点 + hover 下拉 */}
          {store.loggedIn && (
            <>
              <span className="mpc-sep" aria-hidden="true" />
              <div
                className="relative"
                onMouseEnter={() => setMsgPanel(true)}
                onMouseLeave={() => setMsgPanel(false)}
              >
                <button
                  type="button"
                  className="relative flex min-h-[22px] items-center px-1.5 transition-colors hover:text-[var(--mpc-red)]"
                  aria-label={t('mallPc.top.messages')}
                >
                  {t('mallPc.top.messages')}
                  {store.unread > 0 && (
                    <span className="absolute -top-0.5 end-0 flex size-3.5 items-center justify-center rounded-full bg-[var(--mpc-red)] text-[9px] font-bold leading-none text-white">
                      {store.unread}
                    </span>
                  )}
                </button>
                <div
                  className={`mpc-pop absolute end-0 top-full z-50 w-64 border border-[var(--mpc-line)] bg-white shadow-lg ${msgPanel ? 'is-open' : ''}`}
                >
                  <div className="flex items-center justify-between border-b border-[var(--mpc-line)] px-3 py-1.5">
                    <span className="font-medium text-foreground">{t('mallPc.top.messages')}</span>
                    <button type="button" className="text-[var(--mpc-red)] hover:underline" onClick={store.markAllRead}>
                      {t('mallPc.msg.readAll')}
                    </button>
                  </div>
                  <ul className="max-h-56 overflow-y-auto">
                    {MESSAGES.map((m) => {
                      const state = store.messages.find((x) => x.id === m.id)
                      const read = state?.read ?? true
                      return (
                        <li key={m.id}>
                          <button
                            type="button"
                            className="flex w-full items-start gap-2 px-3 py-2 text-start hover:bg-[var(--mpc-red-soft)]"
                            onClick={() => {
                              store.markMsgRead(m.id)
                              setMsgOpenId(m.id)
                            }}
                          >
                            <span
                              className={`mt-1.5 size-1.5 shrink-0 rounded-full ${read ? 'bg-muted-foreground/30' : 'bg-[var(--mpc-red)]'}`}
                              aria-hidden="true"
                            />
                            <span className="line-clamp-1">{t(m.titleKey)}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 消息详情弹层 */}
      <Modal open={!!openMsg} onClose={() => setMsgOpenId(null)} title={openMsg ? t(openMsg.titleKey) : ''}>
        <p className="text-sm leading-6 text-muted-foreground">{openMsg ? t(openMsg.bodyKey) : ''}</p>
      </Modal>
    </div>
  )
}
