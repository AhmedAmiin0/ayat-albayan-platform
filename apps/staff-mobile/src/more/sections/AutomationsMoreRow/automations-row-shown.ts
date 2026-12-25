import type { Can } from '@ab/mobile-kit';
import { crmSectionOn, type CrmSwitches } from '@ab/settings';

/** Only with crm_automations_enabled on and automation.manage held (never a teacher's screen). */
export const automationsRowShown = (config: CrmSwitches, can: Can): boolean =>
  crmSectionOn(config, 'automations') && can('automation.manage');
