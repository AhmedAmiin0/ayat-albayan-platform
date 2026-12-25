import { FormAlert, QueryState, t } from '@ab/web-kit';
import type { CampaignPageProps } from './CampaignPage.types';
import { CampaignReport } from './CampaignReport';
import { CampaignWizard } from './CampaignWizard';
import { useCampaignPage } from './use-campaign-page';

/** A draft opens its wizard; any other state its report (the Broadcast boards). */
export function CampaignPage(props: CampaignPageProps) {
  const v = useCampaignPage(props);
  if (!v.readable) return <FormAlert>{t.common.notFound}</FormAlert>;
  return (
    <QueryState query={v.detail} rows={6} errorText={t.crm.campaigns.errors.load}>
      {(campaign) =>
        campaign.state === 'draft' ? (
          <CampaignWizard key={campaign.id} campaign={campaign} />
        ) : (
          <CampaignReport campaign={campaign} />
        )
      }
    </QueryState>
  );
}
