import type { LeadListItem as LeadItem } from '@ab/shared';
import type { RefObject } from 'react';

export interface LeadActionsProps {
  lead: LeadItem;
  /** The lead's name, or its number when it has none. */
  who: string;
  confirming: boolean;
  askRef: RefObject<HTMLButtonElement | null>;
  onAsk: () => void;
}
