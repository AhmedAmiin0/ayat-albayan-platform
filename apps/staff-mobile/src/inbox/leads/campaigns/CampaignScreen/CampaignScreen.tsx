import { InsetGroup, ListRow, Notice, Screen, StatusChip } from '@ab/mobile-kit';
import { CampaignsOff } from '@/inbox/leads/campaigns/CampaignsOff';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { CampaignLoading } from './CampaignLoading';
import { CampaignMenu } from './CampaignMenu';
import { useCampaignScreen } from './use-campaign-screen';

/** The BroadcastPhoneReport board: state, hold reason, results; the moves in the «⋯» sheet. */
export function CampaignScreen() {
  const s = useCampaignScreen();
  if (!s.read) return <CampaignsOff onBack={s.back} />;
  if (!s.view || !s.detail.data) {
    return <CampaignLoading failed={s.detail.isError} onBack={s.back} onRetry={s.retry} />;
  }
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
