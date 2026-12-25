import { crmSectionOn } from '@ab/settings';
import { usePublicConfig } from '@ab/mobile-kit';
import { useCrmViewer } from '@/inbox/leads/crm/use-crm-viewer';
import type { CampaignsAccess } from './campaigns.types';

/**
 * crm_broadcasts_enabled, the admin base and broadcast.send (docs/77-crm-campaigns-plan rule
 * 15). Off grants nothing, so no campaign read is ever sent.
 */
export function useCampaignsAccess(): CampaignsAccess {
  const on = crmSectionOn(usePublicConfig(), 'broadcasts');
  const viewer = useCrmViewer();
  const read = on && viewer.role === 'admin' && viewer.can('broadcast.send');
  return { read, names: read && viewer.can('inbox.read') };
}
