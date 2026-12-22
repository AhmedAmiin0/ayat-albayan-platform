import { crmSectionOn } from '@ab/settings';
import { usePublicConfig } from '@ab/web-kit';

/** crm_contacts_enabled (a public setting): off until the settings answer. */
export const useContactsOn = (): boolean => crmSectionOn(usePublicConfig(), 'contacts');
