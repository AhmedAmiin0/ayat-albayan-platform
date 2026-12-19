import type { MessageView } from '@ab/shared';
import type { HoldSide } from '@ab/mobile-kit';
import type { BubbleOffers } from '@/inbox/messages/hooks/bubble-offers';

export interface MessageMenuProps {
  /** The long-pressed message; null hides the menu. */
  message: MessageView | null;
  /** Download asks this chat's file endpoint. */
  phone: string;
  /** The held bubble's window y: the held copy is drawn there, the reaction row above it. */
  at: number | null;
  onClose: () => void;
  /** «+» on the reaction row: the emoji sheet for this message. */
  onMoreEmoji: (m: MessageView) => void;
}

export interface MenuHandlers {
  reply: () => void;
  copy: () => void;
  copyPart: () => void;
  selectMany: () => void;
  forward: () => void;
  download: () => void;
  react: (emoji: string | null) => void;
  more: () => void;
}

export interface HeldMenu {
  m: MessageView;
  offers: BubbleOffers;
  ours: boolean;
  side: HoldSide;
  /** The held copy's text: the message's quote line. */
  quote: string;
  canSend: boolean;
  /** Reply is offered but no free text can go now: it shows disabled with the reason. */
  replyClosed: boolean;
  on: MenuHandlers;
}
