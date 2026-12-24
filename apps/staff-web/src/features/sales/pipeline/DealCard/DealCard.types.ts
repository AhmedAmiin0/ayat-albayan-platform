import type { DealCard as DealCardData } from '@ab/shared';

export interface DealCardProps {
  card: DealCardData;
  /** The answer's server_now: ages are counted from it, never from the device clock. */
  now: Date;
  /** Owners shown (inbox or contacts on): the initial and "no owner"; else nobody owns. */
  ownersShown: boolean;
  canMove: boolean;
  /** Dragging is offered on the wide board only. */
  draggable: boolean;
  /** The move request for this deal is waiting: dimmed, no second move. */
  pending: boolean;
  onMove: (card: DealCardData, opener: HTMLElement) => void;
}

/** The contact line: a name, a number shown left to right, or a word. */
export type DealContactLine = { kind: 'text'; text: string } | { kind: 'number'; text: string };

/** What the card shows, worded. */
export interface DealCardView {
  id: string;
  title: string;
  contact: DealContactLine;
  channel: string | null;
  age: string;
  owner: { id: string; name: string; label: string } | null;
  noOwner: boolean;
  ownerLabel: string;
  moveLabel: string;
}
