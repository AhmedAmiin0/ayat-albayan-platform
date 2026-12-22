import { crmContactQuery, crmContactsPageQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { contactCalls, useContactsOn } from '@/features/messaging/contacts/api';
import type { ContactPanelPartsProps } from './ContactPanelParts.types';
import { contactIdOf } from './contact-panel-parts.helpers';

const LOOKUP = 5;

/**
 * The chat's contact, found by its number through the contacts list (contacts.read). While the
 * contacts section is off nothing is asked, so the inbox panel is exactly today's.
 */
export function useContactPanelParts({ phone }: ContactPanelPartsProps) {
  const { can } = usePermissions();
  const on = useContactsOn() && can('contacts.read');
  const filter = { view: 'all' as const, q: phone, limit: LOOKUP };
  const ask = crmContactsPageQuery(contactCalls, { filter, cursor: undefined });
  const id = contactIdOf(useQuery({ ...ask, enabled: on }).data, phone);
  const detail = useQuery({ ...crmContactQuery(contactCalls, String(id)), enabled: id !== null });
  return { contact: on ? detail.data : undefined, editable: can('contacts.edit') };
}
