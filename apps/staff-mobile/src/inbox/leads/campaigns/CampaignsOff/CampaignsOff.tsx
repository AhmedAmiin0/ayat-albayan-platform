import { t } from '@ab/mobile-kit';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import type { CampaignsOffProps } from './CampaignsOff.types';

/** Campaigns reached with the switch off or without the right: nothing of it shows. */
export function CampaignsOff({ onBack }: CampaignsOffProps) {
  return <OffScreen title={t.crm.campaigns.title} message={t.crm.campaigns.off} onBack={onBack} />;
}
