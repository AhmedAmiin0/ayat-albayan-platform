import { crmFieldsQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { catalogCalls, useContactsPeople } from '@/features/messaging/contacts/api';
import type { ContactFiltersProps, FilterMenu } from './ContactFilters.types';
import { fieldChip, filterMenus, pickPatch, searchPatch } from './contact-filters.helpers';

/** The search, the four menus and the one custom-field filter (pick a field, then a value). */
export function useContactFilters({ filters, tags, onPatch }: ContactFiltersProps) {
  const fields = useQuery(crmFieldsQuery(catalogCalls)).data?.items ?? [];
  const { people, me } = useContactsPeople();
  const [picking, setPicking] = useState(false);
  return {
    q: filters.q ?? '',
    search: (q: string) => onPatch(searchPatch(q)),
    menus: filterMenus({ filters, tags, people, me }),
    pick: (key: FilterMenu['key'], value: string) => onPatch(pickPatch(key, value)),
    allLabel: (menu: FilterMenu) => `${menu.label}: ${t.crm.contacts.web.list.filter.all}`,
    fields: fields.filter((f) => !f.archived),
    picking,
    openField: () => setPicking(true),
    closeField: () => setPicking(false),
    applyField: (ask: { field: string; value: string }) => {
      onPatch(ask);
      setPicking(false);
    },
    chip: fieldChip(fields, filters),
    clearField: () => onPatch({ field: undefined, value: undefined }),
  };
}
