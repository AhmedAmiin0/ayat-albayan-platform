import type { CardActionContext, CardBubbleActions } from '@ab/client-core';
import type { ChannelCard, ChannelMessageView } from '@ab/shared';

export interface ChannelCardRowProps {
  message: ChannelMessageView;
  card: ChannelCard;
  /** The thread's zone and clock (useNow): today's cards show only their time. */
  clock: { tz: string; now: Date };
  /** The viewer's card buttons and the requests already answered. */
  cards: CardActionContext;
}

export interface ChannelCardRowView {
  time: string;
  actions: CardBubbleActions;
}
