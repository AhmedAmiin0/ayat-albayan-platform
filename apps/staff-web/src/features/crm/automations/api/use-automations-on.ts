import { crmSectionOn } from '@ab/settings';
import { usePublicConfig } from '@ab/web-kit';

/** crm_automations_enabled (a public setting): off until the settings answer. */
export const useAutomationsOn = (): boolean => crmSectionOn(usePublicConfig(), 'automations');
