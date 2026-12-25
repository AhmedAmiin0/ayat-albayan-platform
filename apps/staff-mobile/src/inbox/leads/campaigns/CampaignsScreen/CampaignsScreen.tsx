import { EmptyState, ErrorState, LazyList, Screen, SkeletonCard, t } from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import { CampaignCard } from './CampaignCard';
import { campaignKey } from './campaigns-screen.helpers';
import { useCampaignsScreen } from './use-campaigns-screen';

/** The BroadcastPhoneList board: one virtualised list of campaigns, newest first. */
export function CampaignsScreen() {
  const s = useCampaignsScreen();
  if (!s.read) {
    return (
      <OffScreen title={t.crm.campaigns.title} message={t.crm.campaigns.off} onBack={s.back} />
    );
  }
  return (
    <Screen list>
      <BackHeader title={t.crm.campaigns.title} onBack={s.back} />
      {s.query.isPending && <SkeletonCard />}
      {s.query.isError && <ErrorState message={t.crm.campaigns.errors.load} onRetry={s.retry} />}
      <LazyList
        testID="campaigns-list"
        paged={s.paged}
        keyExtractor={campaignKey}
        renderItem={({ item }) => <CampaignCard row={item} onOpen={s.open} />}
        ListEmptyComponent={s.empty ? <EmptyState title={t.crm.campaigns.empty.title} /> : null}
      />
    </Screen>
  );
}
