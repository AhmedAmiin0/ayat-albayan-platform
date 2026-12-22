import { crmContactPeopleQuery } from '@ab/client-core';
import type { CrmContactPeople } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import type { FilterPill } from '@ab/mobile-kit';
import { contactCalls } from './contacts-api';

type Person = CrmContactPeople['items'][number];

/**
 * The people who may own a contact (GET /crm/contacts/people, contacts.read): the owner filter,
 * assigning and the import's owner read this one list, never the inbox's or sales' own routes.
 */
export function useContactPeople(enabled: boolean): readonly Person[] {
  return useContactPeopleQuery(enabled).data?.items ?? [];
}

/** The same read with its state, for a sheet that says when it is loading or failed. */
export function useContactPeopleQuery(enabled: boolean) {
  return useQuery({ ...crmContactPeopleQuery(contactCalls), enabled });
}

/** The viewer first under `mine`, then everyone else by the server's order. */
export const meFirst = (
  me: string | null,
  people: readonly Person[],
  mine: string,
): FilterPill<string>[] => [
  ...(me === null ? [] : [{ value: me, label: mine }]),
  ...people.filter((p) => p.id !== me).map((p) => ({ value: p.id, label: p.name })),
];
