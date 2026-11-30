'use client'

import { IconCopy } from '@tabler/icons-react'
import { MutationButton } from '@/components/ui/mutation-button'
import { useOpenAppAsMe } from '@/hooks/use-open-app-as-me'
import { useT } from '@/shared/model/i18n/locale-context'
import type { AppDefinition } from '@/features/applications/domain/app-definition'

type AppViewerOpenAsMeActionProps = {
  app?: AppDefinition
}

export const AppViewerOpenAsMeAction = ({ app }: AppViewerOpenAsMeActionProps) => {
  const t = useT()
  const { isCloning, openAppAsMe } = useOpenAppAsMe()

  return (
    <MutationButton
      variant='primary'
      disabled={!app}
      pending={isCloning}
      pendingLabel={t('Copying app…')}
      onClick={() => {
        if (app) void openAppAsMe(app.id)
      }}
    >
      <IconCopy className='size-4' />
      {t('Copy to my apps')}
    </MutationButton>
  )
}
