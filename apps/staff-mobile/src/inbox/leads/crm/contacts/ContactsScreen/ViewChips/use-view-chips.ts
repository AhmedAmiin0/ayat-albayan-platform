import { crmContactsCountsQuery, crmSavedViewsQuery } from '@ab/client-core';
import { CRM_CONTACT_VIEWS, type CrmContactFilters, type CrmSavedView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t, type FilterPill } from '@ab/mobile-kit';
import { catalogCalls, contactCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import type { ViewChipsProps } from './ViewChips.types';
import { sameFilters } from './view-chips.helpers';

/** A saved view stays picked only while the list shows exactly its filters. */
const shownValue = (p: ViewChipsProps, saved: readonly CrmSavedView[]): string => {
  const view = saved.find((v) => v.id === p.value);
  return view === undefined || sameFilters(view.filters, p.filters) ? p.value : '';
};

/** The four built-in views with the server's counts, then the viewer's own saved views. */
export function useViewChips(p: ViewChipsProps) {
  const counts = useQuery(crmContactsCountsQuery(contactCalls)).data;
  const saved = useQuery(crmSavedViewsQuery(catalogCalls)).data?.items ?? [];
  const built = CRM_CONTACT_VIEWS.map((view): FilterPill<string> => ({
    value: view,
    label: t.crm.contacts.common.views[view],
    ...(counts === undefined ? {} : { count: counts[view] }),
  }));
  const own = saved.map((v): FilterPill<string> => ({ value: v.id, label: v.name }));
  const filtersOf = (value: string): CrmContactFilters => {
    const view = CRM_CONTACT_VIEWS.find((v) => v === value);
    if (view !== undefined) return { view };
    return saved.find((v) => v.id === value)?.filters ?? { view: 'all' };
  };
  return {
    items: [...built, ...own],
    value: shownValue(p, saved),
    pick: (value: string) => p.onPick(value, filtersOf(value)),
  };
}
