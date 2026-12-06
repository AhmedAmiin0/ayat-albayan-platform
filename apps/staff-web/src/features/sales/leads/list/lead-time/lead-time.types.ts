import type { LeadListItem } from '@ab/shared';

export type LeadTimes = Pick<LeadListItem, 'created_at' | 'last_inbound_at'>;

export interface LeadRowTime {
  at: string;
  kind: 'message' | 'added';
}
