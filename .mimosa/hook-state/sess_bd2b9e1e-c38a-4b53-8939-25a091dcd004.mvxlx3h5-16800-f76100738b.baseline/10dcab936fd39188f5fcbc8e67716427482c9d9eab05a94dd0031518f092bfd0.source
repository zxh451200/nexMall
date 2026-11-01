import { ArrowRight, PackageOpen } from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/states'
import { useI18n } from '@/i18n'
import { usePageTitle } from '@/lib/use-page-title'

export function NotFoundPage() {
  const { t } = useI18n()
  usePageTitle('notFound.pageTitle')

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 md:px-6">
      <EmptyState
        icon={<PackageOpen className="h-6 w-6" aria-hidden="true" />}
        title={t('notFound.title')}
        description={t('notFound.body')}
        action={
          <Link
            to="/"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            {t('notFound.action')}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        }
      />
    </div>
  )
}
