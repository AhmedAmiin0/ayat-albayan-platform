import { t, type Can } from '@ab/mobile-kit';
import { crmSectionOn, type CrmSwitches } from '@ab/settings';
import { contactsRowShown } from '@/more/sections/ContactsMoreRow';
import type { CrmRow } from './crm-rows.types';

/** Campaigns need crm_broadcasts_enabled and broadcast.send (docs/77-crm-campaigns-plan r15). */
const CRM_ROWS = [
  { shown: contactsRowShown, title: () => t.crm.contacts.common.title, href: '/more/contacts' },
  {
    shown: (config: CrmSwitches, can: Can) =>
      crmSectionOn(config, 'broadcasts') && can('broadcast.send'),
    title: () => t.crm.campaigns.title,
    href: '/more/campaigns',
  },
] as const;

/** Only the rows shown are returned, so a hidden one leaves no divider in its group. */
export const crmRows = (config: CrmSwitches, can: Can): CrmRow[] =>
  CRM_ROWS.filter((row) => row.shown(config, can)).map((row) => ({
    title: row.title(),
    href: row.href,
  }));
