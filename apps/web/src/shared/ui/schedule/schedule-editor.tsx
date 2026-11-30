'use client'

import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Visible } from '@/components/ui/visible'
import { clampScheduleInteger, defaultSchedule, weekdays } from '@/shared/model/automation-schedule'
import { useT } from '@/shared/model/i18n/locale-context'
import type { ScheduleDraft } from '@/shared/model/automation-schedule'

export const ScheduleEditor = ({
  schedule,
  onScheduleChange
}: {
  schedule: ScheduleDraft
  onScheduleChange: (patch: Partial<ScheduleDraft>) => void
}) => {
  const t = useT()
  const updateSchedule = (patch: Partial<ScheduleDraft>) => onScheduleChange({ ...patch, originalCron: undefined })

  if (schedule.frequency === 'custom') {
    return (
      <fieldset className='grid min-w-0 gap-4'>
        <legend className='mb-4 text-sm font-medium text-foreground'>{t('Schedule')}</legend>
        <FormField
          label={t('Cron expression')}
          field={['schedule', 'originalCron']}
          layout='vertical'
        >
          <Input
            readOnly
            value={schedule.originalCron ?? ''}
          />
        </FormField>
        <div>
          <Button
            type='button'
            variant='outline'
            onClick={() => updateSchedule(defaultSchedule)}
          >
            {t('Replace schedule')}
          </Button>
        </div>
      </fieldset>
    )
  }

  return (
    <fieldset className='grid min-w-0 gap-4'>
      <legend className='mb-4 text-sm font-medium text-foreground'>{t('Schedule')}</legend>
      <div className='grid min-w-0 gap-x-form-column gap-y-4 sm:grid-cols-2'>
        <FormField
          label={t('Frequency')}
          field={['schedule', 'frequency']}
          layout='vertical'
        >
          <Select
            value={schedule.frequency}
            onValueChange={value => updateSchedule({ frequency: value })}
          >
            <SelectTrigger className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='hourly'>{t('Every few hours')}</SelectItem>
              <SelectItem value='daily'>{t('Every day')}</SelectItem>
              <SelectItem value='weekly'>{t('Every week')}</SelectItem>
              <SelectItem value='monthly'>{t('Every month')}</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
        <Visible when={schedule.frequency === 'hourly'}>
          <FormField
            label={t('Interval (hours)')}
            field={['schedule', 'intervalHours']}
            layout='vertical'
          >
            <Input
              type='number'
              className='max-w-48'
              min={1}
              max={24}
              value={schedule.intervalHours}
              onChange={event =>
                updateSchedule({ intervalHours: clampScheduleInteger(Number(event.target.value), 1, 24) })
              }
            />
          </FormField>
        </Visible>
        <Visible when={schedule.frequency !== 'hourly'}>
          <FormField
            label={t('Time')}
            field={['schedule', 'time']}
            layout='vertical'
          >
            <Input
              type='time'
              value={schedule.time}
              onChange={event => updateSchedule({ time: event.target.value || defaultSchedule.time })}
            />
          </FormField>
        </Visible>
        <Visible when={schedule.frequency === 'weekly'}>
          <FormField
            label={t('Day of week')}
            field={['schedule', 'weekday']}
            layout='vertical'
          >
            <Select
              value={schedule.weekday}
              onValueChange={weekday => updateSchedule({ weekday })}
            >
              <SelectTrigger className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {weekdays.map(day => (
                  <SelectItem
                    key={day.value}
                    value={day.value}
                  >
                    {day.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </Visible>
        <Visible when={schedule.frequency === 'monthly'}>
          <FormField
            label={t('Day of month')}
            field={['schedule', 'monthDay']}
            description={t('Choose a day from 1 to 28.')}
            layout='vertical'
          >
            <Input
              type='number'
              className='max-w-48'
              min={1}
              max={28}
              value={schedule.monthDay}
              onChange={event => updateSchedule({ monthDay: clampScheduleInteger(Number(event.target.value), 1, 28) })}
            />
          </FormField>
        </Visible>
      </div>
    </fieldset>
  )
}
