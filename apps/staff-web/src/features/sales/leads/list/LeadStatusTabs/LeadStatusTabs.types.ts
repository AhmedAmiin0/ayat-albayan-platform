import type { LeadStatus } from '@ab/catalog';
import type { LeadStatusCountsQuery } from '@ab/shared';

export type StatusTab = LeadStatus | 'all';

export interface LeadStatusTabsProps {
  value: LeadStatus | undefined;
  /** The toolbar filters the counts follow. */
  filters: LeadStatusCountsQuery;
  onChange: (value: LeadStatus | undefined) => void;
}
