import { leadSortValue } from '@ab/client-core';
import { t, FilterPills } from '@ab/mobile-kit';
import { AssignUnassigned } from '@/inbox/leads/detail/AssignUnassigned';
import { leadSortChoices } from '@/inbox/leads/list/lead-sort';
import {
  ownerPills,
  withAssignee,
  sourcePills,
  withSort,
  withSource,
} from '@/inbox/leads/list/LeadFilterSheet/lead-filter-options';
import type { LeadFilterSheetProps } from '@/inbox/leads/list/LeadFilterSheet/LeadFilterSheet.types';
import { FilterGroup } from './FilterGroup';

/** The source, owner and sort choices; each change returns the whole next filter set. */
export function LeadFilterGroups({ filters, people, assign, onChange }: LeadFilterSheetProps) {
  return (
    <>
      <FilterGroup label={t.leads.source}>
        <FilterPills
          wrap
          role="radiogroup"
          accessibilityLabel={t.leads.source}
          items={sourcePills()}
          value={filters.source ?? ''}
          onChange={(v) => onChange(withSource(filters, v))}
        />
      </FilterGroup>
      <FilterGroup label={t.sales.assign.label}>
        <FilterPills
          wrap
          role="radiogroup"
          accessibilityLabel={t.sales.assign.label}
          items={ownerPills(people)}
          value={filters.assignee ?? ''}
          onChange={(v) => onChange(withAssignee(filters, v))}
        />
        {assign ? <AssignUnassigned owners={people.length} /> : null}
      </FilterGroup>
      <FilterGroup label={t.leads.sortBy}>
        <FilterPills
          wrap
          role="radiogroup"
          accessibilityLabel={t.leads.sortBy}
          items={leadSortChoices()}
          value={leadSortValue(filters)}
          onChange={(v) => onChange(withSort(filters, v))}
        />
      </FilterGroup>
    </>
  );
}
