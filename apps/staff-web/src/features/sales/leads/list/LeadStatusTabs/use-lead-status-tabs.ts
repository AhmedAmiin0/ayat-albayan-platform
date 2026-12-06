import { useQuery } from '@tanstack/react-query';
import { leadStatusCountsQuery } from '@/features/sales/leads/leads.api';
import { statusTabs } from './lead-status-tabs';
import type { LeadStatusTabsProps, StatusTab } from './LeadStatusTabs.types';

/** The tabs with their counts; while the counts load or fail the tabs show without them. */
export function useLeadStatusTabs({ filters, onChange }: Omit<LeadStatusTabsProps, 'value'>) {
  const counts = useQuery(leadStatusCountsQuery(filters));
  const pick = (tab: StatusTab) => onChange(tab === 'all' ? undefined : tab);
  return { tabs: statusTabs(counts.data), pick };
}
