import type { LeadListItem as LeadItem } from '@ab/shared';

export interface LeadListItemProps {
  lead: LeadItem;
  /** The inline reclassify confirm is open on this row. */
  confirming: boolean;
  busy: boolean;
  onAsk: () => void;
  onKeep: () => void;
  onMove: () => void;
}
