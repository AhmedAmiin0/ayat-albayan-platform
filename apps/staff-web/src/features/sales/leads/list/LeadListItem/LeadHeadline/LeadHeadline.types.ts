import type { LeadListItem as LeadItem } from '@ab/shared';

export interface LeadHeadlineProps {
  lead: LeadItem;
  /** The full date and time the lead came in, in the viewer's clock. */
  createdTitle: string;
}
