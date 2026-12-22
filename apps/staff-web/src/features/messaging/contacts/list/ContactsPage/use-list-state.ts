import type { CrmContactFilters, CrmContactRow } from '@ab/shared';
import { useState } from 'react';
import type { ContactsPageProps } from './ContactsPage.types';
import { filtersOf, searchOf } from './list-search';
import { togglePicked, toggleShown } from './picks';

/**
 * The list's filters, saved view and keyset cursors live in the route search; the picks stay
 * here across a search, a filter or a page, so duplicates found apart can be merged.
 */
export function useListState({ search, onSearch }: Omit<ContactsPageProps, 'base'>) {
  const [picked, setPicked] = useState<readonly CrmContactRow[]>([]);
  const filters = filtersOf(search);
  const savedId = search.saved ?? null;
  const cursors = search.after ?? [];
  const show = (next: CrmContactFilters, saved: string | null) =>
    onSearch(searchOf(next, { saved, after: [] }));
  const walk = (after: readonly string[]) => onSearch(searchOf(filters, { saved: savedId, after }));
  return {
    search,
    filters,
    savedId,
    cursors,
    picked,
    show,
    patch: (p: Partial<CrmContactFilters>) => show({ ...filters, ...p }, null),
    walk,
    prev: () => walk(cursors.slice(0, -1)),
    toggle: (row: CrmContactRow) => setPicked(togglePicked(picked, row)),
    toggleAll: (rows: readonly CrmContactRow[]) => setPicked(toggleShown(picked, rows)),
    clearPicked: () => setPicked([]),
  };
}
