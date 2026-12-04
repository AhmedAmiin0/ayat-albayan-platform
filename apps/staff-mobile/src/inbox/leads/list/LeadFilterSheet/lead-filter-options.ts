import { leadSortFromValue } from '@ab/client-core';
import { LEAD_SOURCES, type LeadSource } from '@ab/catalog';
import { t, type FilterPill } from '@ab/mobile-kit';
import { NO_ASSIGNEE } from '@ab/shared';
import type { LeadFilters } from '@/inbox/leads/list/lead-filters';
import type { LeadFilterSheetProps } from './LeadFilterSheet.types';

export function sourcePills(): FilterPill<string>[] {
  return [
    { value: '', label: t.leads.sourceAll },
    ...LEAD_SOURCES.map((s) => ({ value: s, label: t.enums.leadSource[s] })),
  ];
}

export function ownerPills(people: LeadFilterSheetProps['people']): FilterPill<string>[] {
  return [
    { value: '', label: t.leads.assigneeAll },
    { value: NO_ASSIGNEE, label: t.sales.assign.none },
    ...people.map((p) => ({ value: p.id, label: p.name })),
  ];
}

export function withSource(filters: LeadFilters, value: string): LeadFilters {
  return { ...filters, source: LEAD_SOURCES.find((s): s is LeadSource => s === value) };
}

/** The empty pill means any owner. */
export function withAssignee(filters: LeadFilters, value: string): LeadFilters {
  return { ...filters, assignee: value || undefined };
}

export function withSort(filters: LeadFilters, value: string): LeadFilters {
  const { sort, dir } = leadSortFromValue(value);
  return { ...filters, sort, dir };
}

export function sheetResultsLabel(total: number | undefined): string {
  if (total === undefined) return t.common.close;
  return t.mobileLeads.showResults.replace('{n}', String(total));
}
