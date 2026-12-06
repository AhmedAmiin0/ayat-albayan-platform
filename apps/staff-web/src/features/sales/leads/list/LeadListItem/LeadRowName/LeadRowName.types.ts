import type { LeadRowView } from '@/features/sales/leads/list/LeadListItem/LeadListItem.types';

export interface LeadRowNameProps {
  name: string | null;
  row: Pick<LeadRowView, 'phone' | 'source' | 'time'>;
}
