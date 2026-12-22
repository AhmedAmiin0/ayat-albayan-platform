import { crmFieldsQuery, crmTagsQuery } from '@ab/client-core';
import type { CrmContactFilters } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useHolds } from '@ab/mobile-kit';
import { useSalesPeople } from '@/inbox/leads/detail/use-sales-people';
import { catalogCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import type { FilterSheetProps } from './FilterSheet.types';
import { filterGroups, orNone } from './filter-groups';

const itemsOf = <T>(data: { items: T[] } | undefined): T[] => data?.items ?? [];

/** A value is sent only with its field, trimmed. */
const finished = (d: CrmContactFilters): CrmContactFilters => ({
  ...d,
  value: d.field === undefined ? undefined : orNone(d.value),
});

/** A copy of the list's filters; the list changes only on apply. */
export function useFilterSheet(p: FilterSheetProps) {
  const access = useContactsAccess();
  const team = useHolds('leads.assign');
  const [draft, setDraft] = useState<CrmContactFilters>(p.filters);
  const tags = itemsOf(useQuery({ ...crmTagsQuery(catalogCalls), enabled: p.open }).data);
  const fields = itemsOf(useQuery({ ...crmFieldsQuery(catalogCalls), enabled: p.open }).data);
  const people = useSalesPeople(p.open && team).people;
  const set = (patch: Partial<CrmContactFilters>) => setDraft((d) => ({ ...d, ...patch }));
  return {
    draft,
    field: fields.find((f) => f.id === draft.field),
    groups: filterGroups({ draft, set, tags, fields, people, me: access.me }),
    onValue: (v: string) => set({ value: v }),
    clear: () => setDraft({ view: draft.view }),
    apply: () => p.onApply(finished(draft)),
  };
}
