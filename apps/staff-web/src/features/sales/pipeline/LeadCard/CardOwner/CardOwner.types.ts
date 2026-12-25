import type { LeadCardView } from '@/features/sales/pipeline/LeadCard/LeadCard.types';

export interface CardOwnerProps {
  owner: LeadCardView['owner'];
  noOwnerLabel: string;
}
