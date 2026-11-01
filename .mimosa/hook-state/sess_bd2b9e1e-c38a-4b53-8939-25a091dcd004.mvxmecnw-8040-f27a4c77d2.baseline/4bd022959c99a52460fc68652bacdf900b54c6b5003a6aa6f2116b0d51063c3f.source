import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FormGrid, FormLayout } from '@/framework/components/FormLayout'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { RichTextEditor } from '@/framework/components/RichTextEditor'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { Label } from '@/framework/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/framework/ui/tabs'
import { Textarea } from '@/framework/ui/textarea'
import {
  useArticleDetail,
  useSaveArticle,
  type Article,
  type ArticleForm,
  type ArticleLang,
} from './api'

export interface ArticleFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 编辑的文章 id；null 表示新增。 */
  articleId: string | null
  /** 列表行，用于详情未就绪时回填状态。 */
  fallback?: Article | null
}

const LANGS = ['zh-CN', 'en-US'] as const
type LangKey = (typeof LANGS)[number]

const STATUSES = ['draft', 'published'] as const
const FORM_ID = 'content-article-form'
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

interface LangState {
  title: string
  summary: string
  bodyHtml: string
}

type LangsState = Record<LangKey, LangState>

function emptyLangs(): LangsState {
  return {
    'zh-CN': { title: '', summary: '', bodyHtml: '' },
    'en-US': { title: '', summary: '', bodyHtml: '' },
  }
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="text-xs text-destructive" role="alert">
      {message}
    </p>
  )
}

export function ArticleFormDialog({ open, onOpenChange, articleId, fallback }: ArticleFormDialogProps) {
  const { t } = useTranslation()
  const detail = useArticleDetail(open ? articleId : null)
  const save = useSaveArticle()
  const isEdit = !!articleId

  const [slug, setSlug] = useState('')
  const [status, setStatus] = useState('draft')
  const [langs, setLangs] = useState<LangsState>(emptyLangs)
  const [extras, setExtras] = useState<ArticleLang[]>([])
  const [activeLang, setActiveLang] = useState<LangKey>('zh-CN')
  const [errors, setErrors] = useState<Record<string, string>>({})
  /** 详情只回填一次，避免后台刷新覆盖用户正在编辑的内容。 */
  const initializedRef = useRef<string | null>(null)

  const loadingDetail = open && isEdit && detail.isLoading
  const failedDetail = open && isEdit && detail.isError

  const statusOptions = useMemo(() => {
    const list = new Set<string>(STATUSES)
    const current = detail.data?.status ?? fallback?.status
    if (current) list.add(current)
    return [...list]
  }, [detail.data?.status, fallback?.status])

  useEffect(() => {
    if (!open) {
      initializedRef.current = null
      return
    }
    setErrors({})
    setActiveLang('zh-CN')
    if (!articleId) {
      initializedRef.current = null
      setSlug('')
      setStatus('draft')
      setLangs(emptyLangs())
      setExtras([])
      return
    }
    const data = detail.data
    if (!data || initializedRef.current === articleId) return
    initializedRef.current = articleId
    setSlug(data.slug ?? '')
    setStatus(data.status || 'draft')
    const next = emptyLangs()
    const rest: ArticleLang[] = []
    for (const entry of data.langs ?? []) {
      if (entry.lang === 'zh-CN' || entry.lang === 'en-US') {
        next[entry.lang] = {
          title: entry.title ?? '',
          summary: entry.summary ?? '',
          bodyHtml: entry.bodyHtml ?? '',
        }
      } else if (entry.lang) {
        rest.push({ ...entry })
      }
    }
    setLangs(next)
    setExtras(rest)
  }, [open, articleId, detail.data])

  const patchLang = (lang: LangKey, next: Partial<LangState>) => {
    setLangs((cur) => ({ ...cur, [lang]: { ...cur[lang], ...next } }))
    setErrors({})
  }

  const validate = () => {
    const found: Record<string, string> = {}
    if (!slug.trim()) found.slug = t('content.validation.slugRequired')
    else if (!SLUG_RE.test(slug.trim())) found.slug = t('content.validation.slugInvalid')
    if (!langs['zh-CN'].title.trim()) found['zh-CN.title'] = t('content.validation.articleTitleRequired')
    const en = langs['en-US']
    if (!en.title.trim() && (en.summary.trim() || en.bodyHtml.trim())) {
      found['en-US.title'] = t('content.validation.articleTitleRequired')
    }
    return found
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = validate()
    if (Object.keys(found).length > 0) {
      setErrors(found)
      const enIssue = Object.keys(found).some((key) => key.startsWith('en-US'))
      setActiveLang(enIssue ? 'en-US' : 'zh-CN')
      return
    }
    const entries: ArticleLang[] = []
    for (const lang of LANGS) {
      const entry = langs[lang]
      if (!entry.title.trim() && !entry.summary.trim() && !entry.bodyHtml.trim()) continue
      entries.push({
        lang,
        title: entry.title.trim(),
        summary: entry.summary.trim(),
        bodyHtml: entry.bodyHtml,
      })
    }
    const body: ArticleForm = {
      slug: slug.trim(),
      status,
      langs: [...entries, ...extras],
    }
    try {
      await save.mutateAsync({ id: articleId ?? undefined, data: body })
      toast.success(t('common.operateSuccess'))
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.operateFailed'))
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? t('content.article.edit') : t('content.article.add')}
      description={t('content.article.description')}
      size="xl"
      footer={
        <>
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            className="h-11 md:h-9"
            disabled={save.isPending || loadingDetail || failedDetail}
          >
            {t('common.save')}
          </Button>
        </>
      }
    >
      {loadingDetail ? (
        <p className="py-6 text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : failedDetail ? (
        <p className="py-6 text-sm text-destructive" role="alert">
          {t('content.article.loadFailed')}
        </p>
      ) : (
        <FormLayout id={FORM_ID} onSubmit={onSubmit} showRequiredHint>
          <FormGrid cols={2}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="content-article-slug">{t('content.field.slug')}</Label>
              <Input
                id="content-article-slug"
                className="h-11 md:h-9"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value.toLowerCase())
                  setErrors({})
                }}
                placeholder="spring-collection-2025"
                spellCheck={false}
                autoComplete="off"
                maxLength={80}
                aria-invalid={!!errors.slug}
              />
              <p className="text-xs text-muted-foreground">{t('content.hint.slug')}</p>
              <FieldError message={errors.slug} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="content-article-status">{t('content.field.status')}</Label>
              <select
                id="content-article-status"
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40 md:h-9 md:text-sm"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {statusOptions.map((value) => (
                  <option key={value} value={value}>
                    {t(`content.articleStatus.${value}`, { defaultValue: value })}
                  </option>
                ))}
              </select>
            </div>
          </FormGrid>

          <Tabs
            value={activeLang}
            onValueChange={(value) => setActiveLang(value === 'en-US' ? 'en-US' : 'zh-CN')}
            className="flex flex-col gap-2"
          >
            <TabsList>
              {LANGS.map((lang) => (
                <TabsTrigger key={lang} value={lang}>
                  {t(`content.lang.${lang}`)}
                  {errors[`${lang}.title`] ? <span className="text-destructive">*</span> : null}
                </TabsTrigger>
              ))}
            </TabsList>
            {LANGS.map((lang) => (
              <TabsContent key={lang} value={lang} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`content-article-title-${lang}`}>{t('content.field.title')}</Label>
                  <Input
                    id={`content-article-title-${lang}`}
                    className="h-11 md:h-9"
                    value={langs[lang].title}
                    onChange={(e) => patchLang(lang, { title: e.target.value })}
                    maxLength={160}
                    aria-invalid={!!errors[`${lang}.title`]}
                  />
                  <FieldError message={errors[`${lang}.title`]} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`content-article-summary-${lang}`}>{t('content.field.summary')}</Label>
                  <Textarea
                    id={`content-article-summary-${lang}`}
                    rows={2}
                    value={langs[lang].summary}
                    onChange={(e) => patchLang(lang, { summary: e.target.value })}
                    maxLength={400}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>{t('content.field.bodyHtml')}</Label>
                  <RichTextEditor
                    key={lang}
                    value={langs[lang].bodyHtml}
                    onChange={(html) => patchLang(lang, { bodyHtml: html })}
                    placeholder={t('content.article.bodyPlaceholder')}
                  />
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </FormLayout>
      )}
    </ResponsiveDialog>
  )
}
