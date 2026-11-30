'use client'

import type { ReactNode } from 'react'
import { useT } from '@/shared/model/i18n/locale-context'
import { EditorPage } from '@/shared/ui/page/editor-page'
import { PageHeader } from '@/shared/ui/page/page-header'
import { PageContent } from '@/shared/ui/page/page-layout'

export const GeneralSettingsLayout = ({ children }: { children: ReactNode }) => {
  const t = useT()
  return (
    <EditorPage className='gap-2'>
      <PageHeader
        section={{ label: 'Preferences' }}
        title={t('General')}
        description={t('Personalize your appearance, viewer layout, and profile photo.')}
      />
      <PageContent>{children}</PageContent>
    </EditorPage>
  )
}
