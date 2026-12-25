import { Button, t } from '@ab/web-kit';
import type { CampaignFromPicksProps } from './CampaignFromPicks.types';
import { useCampaignFromPicks } from './use-campaign-from-picks';

/** The contacts bulk bar's Campaign: a campaign draft of the picked people. */
export function CampaignFromPicks(props: CampaignFromPicksProps) {
  const v = useCampaignFromPicks(props);
  if (!v.shown) return null;
  return (
    <Button variant="secondary" size="sm" onClick={v.start} disabled={v.busy}>
      {t.crm.campaigns.fromPicks}
    </Button>
  );
}
