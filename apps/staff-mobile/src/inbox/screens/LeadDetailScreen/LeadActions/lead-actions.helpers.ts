import type { LeadView } from '@ab/shared';

/** As on the web: a converted lead (its number may be a family's now) or a lost one books none. */
export const booksTrial = (status: LeadView['status']): boolean =>
  status !== 'converted' && status !== 'lost';
