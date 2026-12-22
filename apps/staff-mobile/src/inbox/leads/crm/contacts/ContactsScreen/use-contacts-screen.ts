import { crmContactsListQuery, crmTagsQuery } from '@ab/client-core';
import {
  CRM_CONTACTS_PAGE_SIZE,
  type CrmContactPage,
  type CrmContactRow,
  type CrmTag,
} from '@ab/shared';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { usePagedQuery } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { catalogCalls, contactCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import { contactHref } from '@/inbox/leads/crm/contacts/contact-links';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import type { ContactsListProps } from './ContactsList/ContactsList.types';
import { useContactsFilters } from './use-contacts-filters';
import { useSelection } from './use-selection';

const rowsOf = (page: CrmContactPage) => page.items;
const tagMap = (tags: readonly CrmTag[] | undefined) => new Map((tags ?? []).map((g) => [g.id, g]));

/** The list: one view chip, the search, the sheet's filters, one infinite keyset read. */
export function useContactsScreen() {
  const access = useContactsAccess();
  const base = useTreeBase();
  const view = useContactsFilters();
  const select = useSelection();
  const ask = { ...view.filters, limit: CRM_CONTACTS_PAGE_SIZE };
  const query = useInfiniteQuery({
    ...crmContactsListQuery(contactCalls, ask),
    enabled: access.read,
  });
  const tags = useQuery({ ...crmTagsQuery(catalogCalls), enabled: access.read }).data?.items;
  const list: ContactsListProps = {
    paged: usePagedQuery(query, rowsOf),
    tags: tagMap(tags),
    serverNow: query.data?.pages[0]?.server_now ?? null,
    selecting: select.on,
    picked: select.picked,
    isPicked: select.has,
    onOpen: (row: CrmContactRow) => router.push(contactHref(base, row.id)),
    onToggle: select.toggle,
  };
  return {
    ...view,
    read: access.read,
    back: () => backWithin(inTree(base, '/more')),
    list,
    select,
  };
}
