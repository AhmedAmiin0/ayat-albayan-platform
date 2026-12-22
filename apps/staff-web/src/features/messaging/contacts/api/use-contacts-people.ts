import { crmContactPeopleQuery } from '@ab/client-core';
import type { CrmContactPeople, CrmInboxPerson } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { meQuery, usePermissions, type Me } from '@ab/web-kit';
import { contactCalls } from './contacts-api';
import { useContactsOn } from './use-contacts-on';

const idOf = (me: Me | null | undefined): string | null => me?.id ?? null;
const itemsOf = (read: CrmContactPeople | undefined) => read?.items ?? [];

/**
 * Who may own a contact: the enabled admins and salespeople (GET /crm/contacts/people, behind
 * the contacts switch and contacts.read, so it works with the inbox off) and the viewer.
 */
export function useContactsPeople(wanted = true): {
  people: readonly CrmInboxPerson[];
  me: string | null;
} {
  const { can } = usePermissions();
  const on = useContactsOn();
  const enabled = [wanted, on, can('contacts.read')].every(Boolean);
  const me = idOf(useQuery(meQuery).data);
  const read = useQuery({ ...crmContactPeopleQuery(contactCalls), enabled });
  return { people: itemsOf(read.data), me };
}
