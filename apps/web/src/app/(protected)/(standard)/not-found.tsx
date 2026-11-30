'use client'

import { useT } from '@/shared/model/i18n/locale-context'
import { PageContent, StandardPage } from '@/shared/ui/page/page-layout'
import { StateView } from '@/shared/ui/state-view'

export default function NotFound() {
  const t = useT()
  return (
    <StandardPage>
      <PageContent className='pt-8'>
        <StateView
          scope='page'
          kind='not-found'
          title={t('Page not found')}
          description={t('This page may have moved, or the record may no longer exist.')}
          actions={[{ label: 'Back to apps', href: '/apps' }]}
        />
      </PageContent>
    </StandardPage>
  )
}
