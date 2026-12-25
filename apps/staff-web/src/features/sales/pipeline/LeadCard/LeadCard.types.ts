import type { PipelineCard } from '@ab/shared';
import type { ChatLink, PipelineBase } from '@/features/sales/pipeline/api';

export interface LeadCardProps {
  card: PipelineCard;
  base: PipelineBase;
  /** The answer's server_now: ages are counted from it, never from the device clock. */
  now: Date;
  /** Owners shown (inbox or contacts on): the initial and no owner; else nobody owns. */
  ownersShown: boolean;
  canMove: boolean;
  /** Dragging is offered on the wide board only, never for a locked card. */
  draggable: boolean;
  /** The move request for this card is waiting: dimmed, no second move. */
  pending: boolean;
  onMove: (card: PipelineCard, opener: HTMLElement) => void;
}

/** What the card shows, worded. */
export interface LeadCardView {
  id: string;
  name: string;
  age: string;
  channel: string;
  second: string | null;
  last: string | null;
  owner: { id: string; name: string; label: string } | null;
  ownerLabel: string;
  otherNumber: boolean;
  moveLabel: string;
  chat: ChatLink | null;
}
