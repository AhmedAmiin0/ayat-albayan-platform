import type { ReactNode } from 'react';
import { View } from 'react-native';
import { EmptyState, ErrorState, Note, SkeletonCard, space, t } from '@ab/mobile-kit';
import type { DealBodyKind } from '@/inbox/leads/pipeline/DealList/DealList.types';

type InPlace = Exclude<DealBodyKind, 'list'>;

/** What stands in place of the list (LazyList shows no skeleton and only a general error). */
export const inPlace: Readonly<Record<InPlace, (retry: () => void) => ReactNode>> = {
  denied: () => <Note alert>{t.crm.pipeline.errors.contacts_required}</Note>,
  missing: () => <EmptyState title={t.crm.pipeline.deals.noPipeline} />,
  failed: (retry) => <ErrorState message={t.crm.pipeline.states.failed} onRetry={retry} />,
  loading: () => (
    <View style={{ gap: space[2] }}>
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </View>
  ),
};
