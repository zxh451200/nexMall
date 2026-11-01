import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/framework/auth/Can'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { Button } from '@/framework/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/framework/ui/tabs'
import { ArticleFormDialog } from './ArticleFormDialog'
import { ArticlesPanel } from './ArticlesPanel'
import { BannerFormDialog } from './BannerFormDialog'
import { BannersPanel } from './BannersPanel'
import { LegalDocFormDialog } from './LegalDocFormDialog'
import { LegalPanel } from './LegalPanel'
import { NewsletterPanel } from './NewsletterPanel'
import type { Article, Banner } from './api'

type TabKey = 'banners' | 'articles' | 'legal' | 'newsletter'

export default function ContentPage() {
  const { t } = useTranslation()
  const [tab, setTab] = useState<TabKey>('banners')
  const [bannerFormOpen, setBannerFormOpen] = useState(false)
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null)
  const [articleFormOpen, setArticleFormOpen] = useState(false)
  const [editingArticle, setEditingArticle] = useState<Article | null>(null)
  const [legalFormOpen, setLegalFormOpen] = useState(false)

  const openBannerForm = (banner: Banner | null) => {
    setEditingBanner(banner)
    setBannerFormOpen(true)
  }

  const openArticleForm = (article: Article | null) => {
    setEditingArticle(article)
    setArticleFormOpen(true)
  }

  const actions = () => {
    if (tab === 'banners') {
      return (
        <Button className="h-11 md:h-9" onClick={() => openBannerForm(null)}>
          <Plus aria-hidden="true" />
          {t('content.banner.add')}
        </Button>
      )
    }
    if (tab === 'articles') {
      return (
        <Button className="h-11 md:h-9" onClick={() => openArticleForm(null)}>
          <Plus aria-hidden="true" />
          {t('content.article.add')}
        </Button>
      )
    }
    if (tab === 'newsletter') {
      return null // 订阅记录只读，导出按钮在面板内
    }
    return (
      <Button className="h-11 md:h-9" onClick={() => setLegalFormOpen(true)}>
        <Plus aria-hidden="true" />
        {t('content.legal.add')}
      </Button>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={t('content.menu')}
        description={t('content.description')}
        actions={<Can perm="content:edit">{actions()}</Can>}
      />

      <Tabs
        value={tab}
        onValueChange={(value) =>
          setTab(value === 'articles' ? 'articles' : value === 'legal' ? 'legal' : value === 'newsletter' ? 'newsletter' : 'banners')
        }
        className="flex flex-col gap-2"
      >
        <TabsList>
          <TabsTrigger value="banners">{t('content.tab.banners')}</TabsTrigger>
          <TabsTrigger value="articles">{t('content.tab.articles')}</TabsTrigger>
          <TabsTrigger value="legal">{t('content.tab.legal')}</TabsTrigger>
          <TabsTrigger value="newsletter">{t('content.tab.newsletter')}</TabsTrigger>
        </TabsList>
        <TabsContent value="banners">
          <BannersPanel onEdit={(banner) => openBannerForm(banner)} />
        </TabsContent>
        <TabsContent value="articles">
          <ArticlesPanel onEdit={(article) => openArticleForm(article)} />
        </TabsContent>
        <TabsContent value="legal">
          <LegalPanel />
        </TabsContent>
        <TabsContent value="newsletter">
          <NewsletterPanel />
        </TabsContent>
      </Tabs>

      <BannerFormDialog
        open={bannerFormOpen}
        onOpenChange={(open) => {
          setBannerFormOpen(open)
          if (!open) setEditingBanner(null)
        }}
        editing={editingBanner}
      />

      <ArticleFormDialog
        open={articleFormOpen}
        onOpenChange={(open) => {
          setArticleFormOpen(open)
          if (!open) setEditingArticle(null)
        }}
        articleId={editingArticle?.id ?? null}
        fallback={editingArticle}
      />

      <LegalDocFormDialog open={legalFormOpen} onOpenChange={setLegalFormOpen} />
    </PageContainer>
  )
}
