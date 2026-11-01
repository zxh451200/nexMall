/**
 * 顶部通栏：仿京东顶部细横条。欢迎语、假登录/退出切换、消息下拉（带未读红点与详情弹层）、
 * 我的订单 / 我的收藏 / 我的购物车 / 帮助中心等纯展示入口。
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MessageSquareText } from 'lucide-react'
import { MESSAGES } from '../data'
import { useStore } from '../store'
import { Modal } from './Modal'

export function TopBar() {
  const { t } = useTranslation()
  const store = useStore()
  const [msgOpenId, setMsgOpenId] = useState<string | null>(null)
  const [dropOpen, setDropOpen] = useState(false)
  const openMsg = MESSAGES.find((m) => m.id === msgOpenId)

  return (
    <div className="bg-[var(--mpc-topbar)] text-xs text-muted-foreground">
      <div className="mx-auto flex h-8 max-w-6xl items-center justify-between px-3 md:px-4">
        <span className="truncate">{t('mallPc.top.slogan')}</span>
        <div className="flex items-center gap-1 md:gap-3">
          {store.loggedIn ? (
            <div
              className="mpc-group relative"
              onMouseEnter={() => setDropOpen(true)}
              onMouseLeave={() => setDropOpen(false)}
            >
              <button type="button" className="flex items-center gap-1 rounded px-1.5 py-1.5 font-medium text-[var(--mpc-red)]">
                {t('mallPc.user.name')}
                {store.isPlus && <span className="mpc-plus-tag">PLUS</span>}
                <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" strokeLinecap="round" />
                </svg>
              </button>
              <div
                className={`mpc-flyout absolute end-0 top-full z-40 w-44 rounded-md border bg-background py-1 shadow-lg ${dropOpen ? '!visible !opacity-100' : ''}`}
              >
                <button type="button" className="block w-full px-3 py-2 text-start hover:bg-muted" onClick={() => store.setCartOpen(true)}>
                  {t('mallPc.top.cart')}
                </button>
                <button type="button" className="block w-full px-3 py-2 text-start hover:bg-muted" onClick={() => store.setFavOpen(true)}>
                  {t('mallPc.top.favorites')}
                </button>
                <button type="button" className="flex w-full items-center gap-1.5 px-3 py-2 text-start hover:bg-muted" onClick={store.openPlus}>
                  <span className="mpc-plus-tag">PLUS</span>
                  {t('mallPc.top.plus')}
                </button>
                <button type="button" className="block w-full px-3 py-2 text-start hover:bg-muted" onClick={() => store.showToast('mallPc.toast.demoOnly')}>
                  {t('mallPc.top.member')}
                </button>
              </div>
            </div>
          ) : (
            <>
              <button type="button" onClick={store.login} className="rounded px-1.5 py-1.5 font-medium text-[var(--mpc-red)] hover:underline">
                {t('mallPc.top.login')}
              </button>
              <button type="button" onClick={store.login} className="rounded px-1.5 py-1.5 hover:text-foreground hover:underline">
                {t('mallPc.top.register')}
              </button>
            </>
          )}
          <span className="text-border" aria-hidden="true">|</span>
          <button type="button" onClick={() => store.showToast('mallPc.toast.demoOnly')} className="rounded px-1.5 py-1.5 hover:text-foreground hover:underline">
            {t('mallPc.top.orders')}
          </button>

          {/* 消息下拉：登录后显示 */}
          {store.loggedIn && (
            <div className="mpc-group relative">
              <button type="button" className="relative flex items-center gap-1 rounded px-1.5 py-1.5 hover:text-foreground">
                <MessageSquareText className="size-3.5" aria-hidden="true" />
                <span className="hidden md:inline">{t('mallPc.top.messages')}</span>
                {store.unread > 0 && (
                  <span className="absolute -end-0.5 top-0.5 flex size-3.5 items-center justify-center rounded-full bg-[var(--mpc-red)] text-[9px] font-bold leading-none text-white">
                    {store.unread}
                  </span>
                )}
              </button>
              <div className="mpc-flyout absolute end-0 top-full z-40 w-64 rounded-md border bg-background shadow-lg">
                <div className="flex items-center justify-between border-b px-3 py-2">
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
                          className="flex w-full items-start gap-2 px-3 py-2 text-start hover:bg-muted"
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
          )}

          <span className="text-border" aria-hidden="true">|</span>
          <button type="button" onClick={() => store.setFavOpen(true)} className="hidden rounded px-1.5 py-1.5 hover:text-foreground hover:underline md:inline">
            {t('mallPc.top.favorites')}
          </button>
          <button type="button" onClick={() => store.setCartOpen(true)} className="hidden rounded px-1.5 py-1.5 hover:text-foreground hover:underline md:inline">
            {t('mallPc.top.cart')}
          </button>
          <button type="button" onClick={() => store.showToast('mallPc.toast.demoOnly')} className="hidden rounded px-1.5 py-1.5 hover:text-foreground hover:underline md:inline">
            {t('mallPc.top.help')}
          </button>
          {store.loggedIn && (
            <>
              <span className="text-border" aria-hidden="true">|</span>
              <button type="button" onClick={store.logout} className="rounded px-1.5 py-1.5 hover:text-foreground hover:underline">
                {t('mallPc.top.logout')}
              </button>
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
