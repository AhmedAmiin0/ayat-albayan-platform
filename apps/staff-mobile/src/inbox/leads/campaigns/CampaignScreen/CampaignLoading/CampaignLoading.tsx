import { ErrorState, Screen, SkeletonCard, t } from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import type { CampaignLoadingProps } from './CampaignLoading.types';

/** The report before it answers: the header stays, so there is always a way back. */
export function CampaignLoading(p: CampaignLoadingProps) {
  return (
    <Screen>
      <BackHeader title={t.crm.campaigns.title} onBack={p.onBack} />
      {p.failed ? (
        <ErrorState message={t.crm.campaigns.errors.load} onRetry={p.onRetry} />
      ) : (
        <SkeletonCard />
      )}
    </Screen>
  );
}
