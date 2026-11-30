'use client'

import { ConfirmMutationDialog } from '@/components/ui/confirm-mutation-dialog'
import { useT } from '@/shared/model/i18n/locale-context'
import { useActivityController } from '../activity-context'

export const ActivityPurgeDialog = () => {
  const t = useT()
  const controller = useActivityController()
  return (
    <ConfirmMutationDialog
      open={controller.purgeOpen}
      onOpenChange={controller.setPurgeOpen}
      title={t('Purge all activity logs?')}
      description={t(
        'Permanently delete all audit events, including those outside the current filters. Rebroid records a new event for the purge.'
      )}
      confirmationText='PURGE'
      confirmLabel={t('Purge all logs')}
      pendingLabel={t('Purging…')}
      pending={controller.isPurging}
      onConfirm={() => void controller.purgeAll()}
    />
  )
}
