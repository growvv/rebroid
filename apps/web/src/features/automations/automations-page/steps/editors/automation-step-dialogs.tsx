'use client'

import { useEffect, useState } from 'react'
import { IconCheck } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { useT } from '@/shared/model/i18n/locale-context'
import type { AutomationStepForm } from '../../editor/builder-utils'

export function AutomationStepSettingsDialog({
  open,
  step,
  onOpenChange,
  onApply
}: {
  open: boolean
  step: AutomationStepForm | null
  onOpenChange: (open: boolean) => void
  onApply: (stepId: string) => void
}) {
  const t = useT()
  const [stepId, setStepId] = useState('')

  useEffect(() => {
    if (open) setStepId(step?.id ?? '')
  }, [open, step?.id])

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent data-editor-dialog=''>
        <DialogHeader>
          <DialogTitle>{t('Step settings')}</DialogTitle>
          <DialogDescription className='sr-only'>{t('Edit selected step settings.')}</DialogDescription>
        </DialogHeader>
        <FormField
          controlId='automation-selected-step-id'
          label={t('Step ID')}
          description={t('Used when referencing this step from other steps.')}
          layout='vertical'
        >
          <Input
            id='automation-selected-step-id'
            value={stepId}
            placeholder={t('Generated when empty')}
            onChange={event => setStepId(event.target.value)}
          />
        </FormField>
        <DialogFooter>
          <Button
            variant='secondary'
            onClick={() => onOpenChange(false)}
          >
            {t('Cancel')}
          </Button>
          <Button
            onClick={() => {
              onApply(stepId)
              onOpenChange(false)
            }}
          >
            <IconCheck className='size-4' />
            {t('Apply')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
