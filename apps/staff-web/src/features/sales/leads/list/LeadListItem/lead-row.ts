import type { LeadListItem } from '@ab/shared';

/** Shared with the list head so chips line up across rows (docs/07 §9). */
export const leadGridClass = 'sm:grid-cols-[36px_minmax(0,1fr)_196px_168px_120px]';

const CLOSED_STATUSES = new Set<LeadListItem['status']>(['converted', 'lost']);

/** A trial can still be booked for a lead that is neither converted nor lost. */
export const isBookableLead = (lead: Pick<LeadListItem, 'status'>): boolean =>
  !CLOSED_STATUSES.has(lead.status);
