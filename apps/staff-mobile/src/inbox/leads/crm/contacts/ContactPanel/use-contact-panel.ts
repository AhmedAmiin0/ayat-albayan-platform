import { crmContactQuery, crmContactsPageQuery } from '@ab/client-core';
import type { CrmContactPage } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { contactCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import type { ContactPanelProps } from './ContactPanel.types';

const LOOKUP = { view: 'all', limit: 5 } as const;

/** The row holding exactly this number; '' while none (its read stays off). */
const holderOf = (page: CrmContactPage | undefined, phone: string): string =>
  page?.items.find((r) => r.phones.includes(phone))?.id ?? '';

/**
 * The chat's contact, found by its number through the contacts search (contacts.read): no inbox
 * route is asked, so the panel works whatever the inbox switch says.
 */
export function useContactPanel({ thread, open }: ContactPanelProps) {
  const access = useContactsAccess();
  const asked = open && access.read;
  const ask = { filter: { ...LOOKUP, q: thread }, cursor: undefined };
  const found = useQuery({ ...crmContactsPageQuery(contactCalls, ask), enabled: asked });
  const id = holderOf(found.data, thread);
  const one = useQuery({ ...crmContactQuery(contactCalls, id), enabled: asked && id !== '' });
  return {
    contact: asked ? one.data : undefined,
    editable: access.can('contacts.edit'),
    canCreate: access.can('tags.manage'),
  };
}
