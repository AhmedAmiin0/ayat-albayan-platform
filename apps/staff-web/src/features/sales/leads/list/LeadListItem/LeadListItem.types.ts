import type { LeadSort } from '@ab/client-core';
import type { LeadListItem as LeadItem } from '@ab/shared';
import type { RefObject } from 'react';

export interface LeadListItemProps {
  lead: LeadItem;
  /** The list order: the row shows the time it is ordered by. */
  order: LeadSort;
  /** The inline reclassify confirm is open on this row. */
  confirming: boolean;
  busy: boolean;
  onAsk: () => void;
  onKeep: () => void;
  onMove: () => void;
}

export interface LeadRowView {
  ask: RefObject<HTMLButtonElement | null>;
  who: string;
  phone: string;
  source: string;
  time: { at: string; text: string; title: string };
  canBook: boolean;
  keep: () => void;
}
