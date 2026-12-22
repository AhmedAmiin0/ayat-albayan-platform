import type { Can } from '@ab/mobile-kit';
import { crmSectionOn, type CrmSwitches } from '@ab/settings';

/**
 * The contacts entry shows only with crm_contacts_enabled on and contacts.read held (a teacher's
 * screen never holds it). The screen decides, so a hidden row leaves no divider in its group.
 */
export const contactsRowShown = (config: CrmSwitches, can: Can): boolean =>
  crmSectionOn(config, 'contacts') && can('contacts.read');
