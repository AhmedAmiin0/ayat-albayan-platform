import { t } from '@ab/web-kit';
import type { LeadSort } from '@ab/client-core';
import type { LeadListItem } from '@ab/shared';

/** Choices are `key` (asc) or `key:desc`; empty string is the default order. */
export const leadSortChoices = (): { value: string; label: string }[] => [
  { value: '', label: t.leads.sort.recent },
  { value: 'last_inbound', label: t.leads.sort.waiting },
  { value: 'created_at:desc', label: t.leads.sort.newest },
  { value: 'created_at', label: t.leads.sort.oldest },
  { value: 'name', label: t.leads.sort.name },
  { value: 'status', label: t.leads.sort.status },
  { value: 'source', label: t.leads.sort.source },
];

type RowTimes = Pick<LeadListItem, 'created_at' | 'last_inbound_at'>;

const arrived = (lead: RowTimes) => ({ at: lead.created_at, label: t.leads.age });

/**
 * The time a row shows is the one its order reads, so the list reads as sorted: when it arrived
 * under the added orders, else its last inbound message (the default order).
 */
export function leadRowTime(lead: RowTimes, { sort }: LeadSort): { at: string; label: string } {
  const inbound = lead.last_inbound_at;
  if (sort === 'created_at' || !inbound) return arrived(lead);
  return { at: inbound, label: t.leads.lastInboundAt };
}
