import { crmSectionOn } from '@ab/settings';
import { usePublicConfig } from '@ab/web-kit';

/** crm_broadcasts_enabled (a public setting): off until the settings answer. */
export const useCampaignsOn = (): boolean => crmSectionOn(usePublicConfig(), 'broadcasts');
