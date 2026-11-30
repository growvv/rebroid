'use client'

import { useT } from '@/shared/model/i18n/locale-context'
import { PageContent, StandardPage } from '@/shared/ui/page/page-layout'
import { StateView } from '@/shared/ui/state-view'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT()
  return (
    <StandardPage>
      <PageContent className='pt-8'>
        <StateView
          scope='page'
          kind='error'
          title={t('This page couldn’t load')}
          description={t(
            'Something interrupted the request. Try again, or return to Overview to check the platform’s status.'
          )}
          requestId={error.digest}
          actions={[
            { label: 'Try again', onClick: reset },
            { label: 'Go to overview', href: '/platform' }
          ]}
        />
      </PageContent>
    </StandardPage>
  )
}
