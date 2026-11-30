'use client'

import { useT } from '@/shared/model/i18n/locale-context'
import { StateView } from '@/shared/ui/state-view'

export default function ViewerErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT()
  return (
    <main className='flex min-h-screen items-center justify-center overflow-hidden bg-black p-6'>
      <StateView
        scope='immersive'
        kind='error'
        title={t('Viewer unavailable')}
        description={t('The live display could not finish loading.')}
        detail='Try again, or restart the app if the viewer does not recover.'
        actions={[{ label: 'Try again', onClick: reset }]}
      />
    </main>
  )
}
