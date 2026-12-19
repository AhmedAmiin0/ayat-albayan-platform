import { crmSectionOn } from '@ab/settings';
import { usePublicConfig } from '@ab/mobile-kit';

/** crm_inbox_enabled (a public setting): off until the settings answer. */
export const useCrmOn = (): boolean => crmSectionOn(usePublicConfig(), 'inbox');
