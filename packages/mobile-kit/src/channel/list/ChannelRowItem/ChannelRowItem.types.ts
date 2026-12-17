import type { CardActionContext, ChannelAudience, ChannelRow, MenuOffers } from '@ab/client-core';
import type { ChannelMessageView } from '@ab/shared';

/** What a row's gestures open in the thread. */
export interface RowActions {
  onHold: (message: ChannelMessageView, offers: MenuOffers) => void;
  onReply: (message: ChannelMessageView) => void;
  onReads: (message: ChannelMessageView) => void;
  onJump: (id: string) => void;
}

export interface ChannelRowItemProps {
  row: ChannelRow;
  audience: ChannelAudience;
  mode: 'write' | 'read' | 'closed';
  clock: { tz: string; now: Date };
  /** Jumped to, or held for its menu: its brand edge. */
  lit: boolean;
  actions: RowActions;
  cards: CardActionContext;
}
