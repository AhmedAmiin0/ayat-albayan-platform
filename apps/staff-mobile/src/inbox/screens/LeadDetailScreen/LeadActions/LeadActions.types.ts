import type { LeadView } from '@ab/shared';

export interface LeadActionsProps {
  lead: LeadView;
  /** The lead's name, or its number when it has none. */
  title: string;
}
