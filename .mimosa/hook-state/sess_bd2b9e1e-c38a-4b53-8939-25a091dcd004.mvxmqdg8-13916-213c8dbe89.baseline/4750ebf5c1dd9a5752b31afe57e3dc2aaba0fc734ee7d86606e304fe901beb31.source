/**
 * QaPanel：详情弹层「问大家」页签（与 ReviewsPanel 同风格，父组件以 key={product.id} 渲染）。
 * 问题列表（问句粗体、N 人回答、展开看回答、精选回答标记）；
 * 「我也问一问」提交后问题置顶显示「等待回答」，3 秒后自动出现一条带「网友」标签的 mock 回答。
 */
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MessageCircleQuestion, ThumbsUp } from 'lucide-react'
import { QA_BY_PRODUCT, type Product, type QaAnswer } from '../data'
import { ArtImage } from './ArtImage'

interface MyQuestion {
  id: string
  text: string
  answered: boolean
  answerKey: string
  answerUser: string
  answerLikes: number
}

/** mock 网友回答池（与 data.ts 的 mallPc.qa.a01..a12 对应） */
const NETIZEN_ANSWERS = Array.from({ length: 12 }, (_, i) => `mallPc.qa.a${String(i + 1).padStart(2, '0')}`)
const NETIZEN_NAMES = ['风**', '屿**', '禾**', '木**', '森**', '星**']

function AnswerRow({
  answer,
  product,
  tag,
  tagTone,
}: {
  answer: QaAnswer
  product: Product
  tag?: string
  tagTone?: 'featured' | 'netizen'
}) {
  const { t } = useTranslation()
  return (
    <div className="flex gap-2.5">
      <div
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
        style={{ background: `linear-gradient(135deg, var(--mpc-art-${product.art}a), var(--mpc-art-${product.art}b))` }}
        aria-hidden="true"
      >
        {answer.user.slice(0, 1)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span>{answer.user}</span>
          {tag && (
            <span
              className={`rounded-sm px-1.5 py-px text-[10px] font-medium ${
                tagTone === 'featured' ? 'bg-[var(--mpc-red-soft)] text-[var(--mpc-red)]' : 'bg-muted text-muted-foreground'
              }`}
            >
              {tag}
            </span>
          )}
          <span className="ms-auto flex items-center gap-0.5 tabular-nums">
            <ThumbsUp className="size-3" aria-hidden="true" />
            {answer.likes}
          </span>
        </p>
        <p className="mt-1 text-sm leading-relaxed">{t(answer.contentKey)}</p>
      </div>
    </div>
  )
}

export function QaPanel({ product }: { product: Product }) {
  const { t } = useTranslation()
  const baseQa = QA_BY_PRODUCT[product.id] ?? []
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [myQuestions, setMyQuestions] = useState<MyQuestion[]>([])
  const [draft, setDraft] = useState('')
  const [inputError, setInputError] = useState(false)
  const seq = useRef(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  // 组件卸载（切换商品由父组件 key 重挂载）时清理「3 秒后出现回答」的定时器
  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  // 我的问题：置顶 + 「等待回答」→ 3 秒后自动生成一条网友回答
  const submit = () => {
    const text = draft.trim()
    if (!text) {
      setInputError(true)
      return
    }
    setInputError(false)
    setDraft('')
    const id = `mine-${++seq.current}`
    const answerKey = NETIZEN_ANSWERS[Math.floor(Math.random() * NETIZEN_ANSWERS.length)]!
    const answerUser = NETIZEN_NAMES[Math.floor(Math.random() * NETIZEN_NAMES.length)]!
    setMyQuestions((prev) => [
      { id, text, answered: false, answerKey, answerUser, answerLikes: Math.floor(Math.random() * 30) },
      ...prev,
    ])
    timers.current.push(
      setTimeout(() => {
        setMyQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, answered: true } : q)))
      }, 3000),
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {/* 问题列表（我的提问置顶在前） */}
      <ul className="flex flex-col gap-3">
        {myQuestions.map((q) => (
          <li key={q.id} className="rounded-lg border border-[var(--mpc-red)]/40 bg-[var(--mpc-red-soft)]/50 p-3">
            <p className="flex items-start gap-2 text-sm font-bold">
              <MessageCircleQuestion className="mt-0.5 size-4 shrink-0 text-[var(--mpc-red)]" aria-hidden="true" />
              <span className="min-w-0 flex-1">{q.text}</span>
              {!q.answered ? (
                <span className="mpc-qa-wait shrink-0 rounded-full border border-[var(--mpc-gold)] px-2 py-0.5 text-[10px] font-normal text-[#b8860b]">
                  {t('mallPc.qa.waiting')}
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-[var(--mpc-red)] px-2 py-0.5 text-[10px] font-normal text-white">
                  {t('mallPc.qa.answerCount', { count: 1 })}
                </span>
              )}
            </p>
            {q.answered && (
              <div className="mt-2.5">
                <AnswerRow
                  product={product}
                  answer={{ id: `${q.id}-a`, user: q.answerUser, contentKey: q.answerKey, likes: q.answerLikes }}
                  tag={t('mallPc.qa.netizen')}
                  tagTone="netizen"
                />
              </div>
            )}
          </li>
        ))}
        {baseQa.map((q) => {
          const open = !!expanded[q.id]
          const sorted = [...q.answers].sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false))
          return (
            <li key={q.id} className="border-b border-border/60 pb-3 last:border-none last:pb-0">
              <p className="flex items-start gap-2 text-sm font-bold">
                <MessageCircleQuestion className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1">{t(q.questionKey)}</span>
                <span className="shrink-0 text-xs font-normal text-muted-foreground">
                  {t('mallPc.qa.answerCount', { count: q.answers.length })}
                </span>
              </p>
              {/* 未展开时直接露出精选回答摘要 */}
              {!open && sorted[0]?.featured && (
                <div className="mt-2 ps-6">
                  <AnswerRow product={product} answer={sorted[0]} tag={t('mallPc.qa.featured')} tagTone="featured" />
                </div>
              )}
              {open && (
                <div className="mt-2.5 flex flex-col gap-3 ps-6">
                  {sorted.map((a) => (
                    <AnswerRow
                      key={a.id}
                      product={product}
                      answer={a}
                      tag={a.featured ? t('mallPc.qa.featured') : undefined}
                      tagTone="featured"
                    />
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setExpanded((prev) => ({ ...prev, [q.id]: !open }))}
                className="mt-1.5 ms-6 min-h-8 rounded-full px-2 text-xs text-muted-foreground transition hover:text-[var(--mpc-red)]"
              >
                {open ? t('mallPc.qa.collapse') : t('mallPc.qa.expand', { count: q.answers.length })}
              </button>
            </li>
          )
        })}
      </ul>

      {/* 我也问一问 */}
      <div className="sticky bottom-0 -mx-1 flex items-center gap-2 border-t bg-background px-1 pb-1 pt-3">
        <ArtImage product={product} className="size-9 shrink-0 rounded-full" />
        <input
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            setInputError(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit()
          }}
          placeholder={t('mallPc.qa.inputPh')}
          aria-label={t('mallPc.qa.inputPh')}
          className={`min-h-10 flex-1 rounded-full border bg-muted/40 px-4 text-sm outline-none transition focus:border-[var(--mpc-red)] ${
            inputError ? 'border-[var(--mpc-red)]' : 'border-border'
          }`}
        />
        <button
          type="button"
          onClick={submit}
          className="min-h-10 shrink-0 rounded-full bg-[var(--mpc-red)] px-5 text-sm font-medium text-white transition hover:bg-[var(--mpc-red-dark)]"
        >
          {t('mallPc.qa.ask')}
        </button>
      </div>
      {inputError && <p className="text-xs text-[var(--mpc-red)]">{t('mallPc.qa.needText')}</p>}
    </div>
  )
}
