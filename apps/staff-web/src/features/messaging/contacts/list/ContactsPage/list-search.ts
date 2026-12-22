import { crmContactFilterShape, type CrmContactFilters } from '@ab/shared';
import { z } from 'zod';
import type { ContactsSearch } from '@/features/messaging/contacts/api';

const filtersSchema = z.object(crmContactFilterShape);

/** The list's filters as the URL holds them (the saved view and cursors left out); «all» first. */
export const filtersOf = (search: ContactsSearch): CrmContactFilters => filtersSchema.parse(search);

const filled = (value: unknown): boolean => value !== undefined && value !== '';

/** Only what is set goes into the URL: «all», an empty search and the first page stay out. */
export function searchOf(
  filters: CrmContactFilters,
  ask: { saved: string | null; after: readonly string[] },
): ContactsSearch {
  const all = {
    ...filters,
    view: filters.view === 'all' ? undefined : filters.view,
    saved: ask.saved ?? undefined,
    after: ask.after.length === 0 ? undefined : [...ask.after],
  };
  return Object.fromEntries(Object.entries(all).filter(([, v]) => filled(v)));
}
