import { useState } from 'react';
import { useClock, usePermissions } from '@ab/web-kit';
import { useContactsOn } from '@/features/messaging/contacts/api';
import type { ContactsPageProps } from './ContactsPage.types';
import { headActions, tableView } from './contacts-page.helpers';
import { useContactsReads } from './use-contacts-reads';
import { useListState } from './use-list-state';

/** The list: its filters and picks, one page with its counts, and the header's actions. */
export function useContactsPage({ base }: ContactsPageProps) {
  const { can } = usePermissions();
  const readable = useContactsOn() && can('contacts.read');
  const list = useListState();
  const clock = useClock();
  const [creating, setCreating] = useState(false);
  const { filters, cursors, picked } = list;
  const reads = useContactsReads({ readable, filters, cursors });
  const table = tableView({
    page: reads.page.data,
    counts: reads.counts,
    tags: reads.tags,
    filters,
    picked,
    cursors,
    clock,
  });
  return {
    readable,
    base,
    list,
    page: reads.page,
    counts: reads.counts,
    tags: reads.tags,
    ...table,
    toggleAll: () => list.toggleAll(table.items),
    goNext: () => list.walk(table.nextStack),
    can: headActions(can, base),
    creating,
    openCreate: () => setCreating(true),
    closeCreate: () => setCreating(false),
  };
}
