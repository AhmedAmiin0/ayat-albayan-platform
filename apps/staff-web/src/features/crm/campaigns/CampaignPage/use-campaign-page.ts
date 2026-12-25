import { crmBroadcastQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { campaignCalls, useCampaignsOn } from '@/features/crm/campaigns/api';
import type { CampaignPageProps } from './CampaignPage.types';

/** One campaign: nothing is asked while the section is off or the key is missing. */
export function useCampaignPage({ id }: CampaignPageProps) {
  const { can } = usePermissions();
  const readable = useCampaignsOn() && can('broadcast.send');
  const detail = useQuery({ ...crmBroadcastQuery(campaignCalls, id), enabled: readable });
  return { readable, detail };
}
