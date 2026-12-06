import type { LeadSort } from '@ab/client-core';
import type { LeadRowTime, LeadTimes } from './lead-time.types';

const added = (lead: LeadTimes): LeadRowTime => ({ at: lead.created_at, kind: 'added' });

/** The default order is the last inbound message, so the row shows it unless sorted by added. */
export function leadRowTime(lead: LeadTimes, order: LeadSort): LeadRowTime {
  const byAdded = order.sort === 'created_at' || lead.last_inbound_at === null;
  return byAdded ? added(lead) : { at: lead.last_inbound_at ?? lead.created_at, kind: 'message' };
}
