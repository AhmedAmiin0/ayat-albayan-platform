import type { CardBubbleActions, ChannelCardActions } from '@ab/client-core';
import type { ChannelCard, ChannelMessageView } from '@ab/shared';

export interface ChannelCardRowProps {
  message: ChannelMessageView;
  card: ChannelCard;
  tz: string;
  /** The thread's one ticking clock: today's cards show only their time. */
  now: Date;
  /** The viewer's card buttons, bound per card here. */
  cards?: ChannelCardActions | undefined;
  /** Requests a later card already answered: no buttons. */
  answered: ReadonlySet<string>;
}

export interface ChannelCardRowView {
  time: string;
  actions: CardBubbleActions;
}
