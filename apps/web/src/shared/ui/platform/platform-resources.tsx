'use client'

import { Section } from '@/components/ui/section'
import { useT } from '@/shared/model/i18n/locale-context'
import { QuickGlanceCard } from '@/shared/ui/settings/quick-glance-card'
import type { SystemResources } from '@/shared/contracts/system-resources'

export const PlatformResources = ({
  resources,
  loading = !resources
}: {
  resources?: SystemResources
  loading?: boolean
  isRefreshing?: boolean
  onRefresh?: () => Promise<void>
}) => {
  const t = useT()
  return (
    <Section
      surface='plain'
      title={t('Managed inventory')}
      headingSpacing='default'
      contentClassName='gap-4'
      className='w-full'
    >
      <div className='grid grid-cols-3 gap-3 max-xl:grid-cols-2 max-sm:grid-cols-1'>
        <QuickGlanceCard
          loading={loading}
          label={t('Containers')}
          value={resources?.containersTotal ?? 0}
          hint='Managed containers visible to Docker'
        />
        <QuickGlanceCard
          loading={loading}
          label={t('Running')}
          value={resources?.containersRunning ?? 0}
          hint='Managed containers currently running'
        />
        <QuickGlanceCard
          loading={loading}
          label={t('Stopped')}
          value={resources?.containersStopped ?? 0}
          hint='Managed containers not currently running'
        />
      </div>
    </Section>
  )
}
