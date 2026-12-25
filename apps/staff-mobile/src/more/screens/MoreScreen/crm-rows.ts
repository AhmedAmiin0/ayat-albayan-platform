import { t } from '@ab/mobile-kit';
import { crmSectionOn, type CrmSwitches } from '@ab/settings';
import { contactsRowShown } from '@/more/sections/ContactsMoreRow';
import type { CrmRow, Who } from './crm-rows.types';

/** Campaigns: the switch, the admin base and broadcast.send (docs/77-crm-campaigns-plan r15). */
const CRM_ROWS = [
  {
    shown: (config: CrmSwitches, who: Who) => contactsRowShown(config, who.can),
    title: () => t.crm.contacts.common.title,
    href: '/more/contacts',
  },
  {
    shown: (config: CrmSwitches, who: Who) =>
      crmSectionOn(config, 'broadcasts') && who.admin && who.can('broadcast.send'),
    title: () => t.crm.campaigns.title,
    href: '/more/campaigns',
  },
] as const;

/** Only the rows shown are returned, so a hidden one leaves no divider in its group. */
export const crmRows = (config: CrmSwitches, who: Who): CrmRow[] =>
  CRM_ROWS.filter((row) => row.shown(config, who)).map((row) => ({
    title: row.title(),
    href: row.href,
  }));
