'use client'

import { ConfirmMutationDialog } from '@/components/ui/confirm-mutation-dialog'
import { RuntimeConfirmationDialog } from '@/features/applications/viewer/actions/app-viewer-power-action/dialogs/runtime-confirmation-dialog'
import { StartProfileDialog } from '@/features/applications/viewer/actions/app-viewer-power-action/dialogs/start-profile-dialog'
import { useRuntimePowerActionContext } from '@/features/applications/viewer/actions/app-viewer-power-action/runtime-power-action-context'
import { useT } from '@/shared/model/i18n/locale-context'

const RecreateRuntimeDialog = () => {
  const t = useT()
  const context = useRuntimePowerActionContext()

  return (
    <ConfirmMutationDialog
      open={context.recreateDialogOpen}
      title={`Recreate the runtime for ${context.appName || 'this app'}?`}
      description={t(
        'Rebroid replaces the container and network, then starts Android with the active profile. Data stored only in the old container is lost. Saved settings and persistent profiles are kept.'
      )}
      tone='danger'
      confirmLabel={t('Recreate runtime')}
      confirmDisabled={context.dialogDisabled}
      pendingLabel={t('Recreating…')}
      pending={context.isRecreatingAction}
      onOpenChange={context.onRecreateDialogOpenChange}
      onConfirm={context.onRecreateConfirm}
    />
  )
}

export const RuntimePowerDialogs = () => (
  <>
    <StartProfileDialog />
    <RuntimeConfirmationDialog kind='stop' />
    <RuntimeConfirmationDialog kind='restart' />
    <RecreateRuntimeDialog />
  </>
)
