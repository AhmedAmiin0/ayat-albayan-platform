import {
  ErrorState,
  InsetGroup,
  ListRow,
  Notice,
  Screen,
  SkeletonCard,
  StatusChip,
  t,
} from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import { CampaignMenu } from './CampaignMenu';
import { useCampaignScreen } from './use-campaign-screen';

/** The BroadcastPhoneReport board: state, hold reason, results; the moves in the «⋯» sheet. */
export function CampaignScreen() {
  const s = useCampaignScreen();
  if (!s.read) {
    return (
      <OffScreen title={t.crm.campaigns.title} message={t.crm.campaigns.off} onBack={s.back} />
    );
  }
  if (s.detail.isError) {
    return <ErrorState message={t.crm.campaigns.errors.load} onRetry={s.retry} />;
  }
  if (!s.view || !s.detail.data) return <SkeletonCard />;
  return (
    <Screen scroll>
      <BackHeader
        title={s.detail.data.name}
        onBack={s.back}
        trailing={<CampaignMenu view={s.view} {...s.moves} />}
      />
      <StatusChip {...s.view.chip} />
      {s.view.held && <Notice message={s.view.held} />}
      {s.error && <Notice message={s.error} />}
      <InsetGroup>
        {s.view.lines.map((line) => (
          <ListRow key={line.key} title={line.text} />
        ))}
      </InsetGroup>
      <Notice message={s.hint} />
    </Screen>
  );
}
