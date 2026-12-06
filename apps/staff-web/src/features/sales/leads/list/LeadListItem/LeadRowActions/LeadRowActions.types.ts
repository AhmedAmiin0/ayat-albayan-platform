import type { LeadListItem as LeadItem } from '@ab/shared';
import type { LeadRowView } from '@/features/sales/leads/list/LeadListItem/LeadListItem.types';

export interface LeadRowActionsProps {
  lead: LeadItem;
  row: Pick<LeadRowView, 'ask' | 'who' | 'canBook'>;
  confirming: boolean;
  onAsk: () => void;
}
