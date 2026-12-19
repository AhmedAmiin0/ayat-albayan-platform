import { crmSectionOn } from '@ab/settings';
import { usePublicConfig } from '@ab/web-kit';

/** crm_inbox_enabled (a public setting): off until the settings answer. */
export const useCrmInboxOn = (): boolean => crmSectionOn(usePublicConfig(), 'inbox');
