import { useNavigate } from '@tanstack/react-router';
import { usePermissions } from '@ab/web-kit';
import { campaignWrites, useCampaignsOn, useCampaignWrite } from '@/features/crm/campaigns/api';
import type { CampaignFromPicksProps } from './CampaignFromPicks.types';

/** A draft of the picked people, opened at once; only with the section on and the key held. */
export function useCampaignFromPicks({ ids }: CampaignFromPicksProps) {
  const { can } = usePermissions();
  const navigate = useNavigate();
  const create = useCampaignWrite(campaignWrites.create);
  return {
    shown: useCampaignsOn() && can('broadcast.send'),
    busy: create.isPending,
    start: () =>
      create.mutate(
        { contact_ids: [...ids] },
        { onSuccess: ({ id }) => void navigate({ to: '/admin/campaigns/$id', params: { id } }) },
      ),
  };
}
