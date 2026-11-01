// 问大家：问题列表（展开回答）+ 「我也问一问」提交（等待回答 → 3 秒后模拟回答）
import { useMemo, useState } from 'react'
import { ChevronDown, HelpCircle, MessageCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { mockQas, pick, type QaItem } from './data'
import { useMall, useZh } from './store'
import { Avatar } from './review'

function QaEntry({ item, featured }: { item: QaItem; featured: boolean }) {
  const { t } = useTranslation()
  const zh = useZh()
  const [open, setOpen] = useState(false)

  return (
    <div className="mpm-qa-in border-b border-border/60 py-3 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[44px] w-full items-start gap-2 text-start"
      >
        <Avatar hue={item.hue} name={item.user} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[10px] text-muted-foreground">
            {item.user} · {t('mallMp.qa.asker')}
          </span>
          <span className="mt-0.5 block text-xs font-medium leading-5 text-foreground">
            {pick(item.question, zh)}
          </span>
          <span className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
            <MessageCircle className="h-3 w-3" />
            {t('mallMp.qa.answers', { n: item.answers.length })}
            {featured && (
              <span className="ms-1 rounded bg-[var(--mpm-gold)]/15 px-1 py-px text-[9px] font-medium text-yellow-700">
                {t('mallMp.qa.hasFeatured')}
              </span>
            )}
          </span>
        </span>
        <ChevronDown
          className={`mt-3 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="mt-1 space-y-2 ps-11">
          {item.answers.map((a, i) => (
            <div key={i} className="rounded-xl bg-muted/50 p-2.5">
              <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <span
                  className="grid h-5 w-5 place-items-center rounded-full text-[9px] font-bold text-white"
                  style={{
                    background: `linear-gradient(135deg, hsl(${a.hue} 70% 62%), hsl(${(a.hue + 50) % 360} 75% 52%))`,
                  }}
                  aria-hidden
                >
                  {a.user.slice(0, 1)}
                </span>
                {a.user}
                {i === 0 && featured && (
                  <span className="rounded bg-[var(--mpm-gold)] px-1 py-px text-[9px] font-bold text-amber-950">
                    {t('mallMp.qa.featured')}
                  </span>
                )}
                <span className="ms-auto tabular-nums">{t('mallMp.qa.likes', { n: a.likes })}</span>
              </p>
              <p className="mt-1 text-xs leading-5 text-foreground">{pick(a.content, zh)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** 详情弹层「问大家」页签 */
export function QaSection({ productId }: { productId: string }) {
  const { t } = useTranslation()
  const zh = useZh()
  const allMyQas = useMall((s) => s.myQas)
  const addQa = useMall((s) => s.addQa)
  const resolveQa = useMall((s) => s.resolveQa)
  const [input, setInput] = useState('')
  const [expanded, setExpanded] = useState(false)

  const myQas = useMemo(
    () => allMyQas.filter((q) => q.productId === productId),
    [allMyQas, productId],
  )

  const mock = useMemo(() => mockQas(productId), [productId])
  const shown = expanded ? mock : mock.slice(0, 3)

  const ask = () => {
    const q = input.trim()
    if (!q) {
      toast.warning(t('mallMp.qa.needQuestion'))
      return
    }
    addQa(productId, q)
    setInput('')
    toast.success(t('mallMp.qa.asked'))
    // 3 秒后自动出现 mock 网友回答
    const id = useMall.getState().myQas[0]?.id
    window.setTimeout(() => {
      if (id) resolveQa(id)
      toast.info(t('mallMp.qa.answeredToast'))
    }, 3000)
  }

  return (
    <div>
      {/* 我的提问（置顶：等待回答 / 已有回答） */}
      {myQas.map((q) => (
        <div key={q.id} className="mpm-qa-in border-b border-border/60 py-3">
          <div className="flex items-start gap-2">
            <span className="mpm-pop grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--mpm-red)]/10 text-[var(--mpm-red)]">
              <HelpCircle className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] text-muted-foreground">
                {t('mallMp.qa.mineTag')}
              </p>
              <p className="mt-0.5 text-xs font-medium leading-5 text-foreground">{q.question}</p>
              {q.pending ? (
                <p className="mt-1 flex items-center gap-1 text-[10px] text-[var(--mpm-gold)]">
                  <span className="mpm-dot-jump h-1.5 w-1.5 rounded-full bg-[var(--mpm-gold)]" />
                  {t('mallMp.qa.pending')}
                </p>
              ) : (
                q.answer && (
                  <div className="mt-1.5 rounded-xl bg-muted/50 p-2.5">
                    <p className="text-[10px] font-semibold text-muted-foreground">
                      {t('mallMp.qa.answerer')}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-foreground">{pick(q.answer, zh)}</p>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      ))}

      {/* mock 问答列表 */}
      <div>
        {shown.map((item) => (
          <QaEntry key={item.id} item={item} featured={item.answers.length >= 2} />
        ))}
        {mock.length > 3 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="min-h-[44px] w-full text-center text-xs text-[var(--mpm-red)]"
          >
            {expanded
              ? t('mallMp.qa.collapse')
              : t('mallMp.qa.expandAll', { n: mock.length })}
          </button>
        )}
      </div>

      {/* 我也问一问 */}
      <div className="sticky bottom-0 flex items-center gap-2 border-t bg-background/95 p-3 backdrop-blur">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') ask()
          }}
          maxLength={60}
          placeholder={t('mallMp.qa.askPlaceholder')}
          className="min-h-[40px] min-w-0 flex-1 rounded-full border bg-background px-4 text-xs outline-none placeholder:text-muted-foreground/60 focus:border-[var(--mpm-red)]"
        />
        <button
          type="button"
          onClick={ask}
          className="mpm-press h-10 shrink-0 rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] px-5 text-xs font-bold text-white shadow"
        >
          {t('mallMp.qa.askBtn')}
        </button>
      </div>
    </div>
  )
}
