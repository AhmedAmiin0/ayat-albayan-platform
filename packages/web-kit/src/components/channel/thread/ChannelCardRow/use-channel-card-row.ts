import { cardBubbleActions, channelTimeText } from '@ab/client-core';
import { useClock } from '@ab/web-kit/lib/clock';
import type { ChannelCardRowProps, ChannelCardRowView } from './ChannelCardRow.types';

/** When the card arrived, on the viewer's clock (as a bubble's time), and its buttons. */
export function useChannelCardRow(p: ChannelCardRowProps): ChannelCardRowView {
  const clock = useClock();
  return {
    time: channelTimeText({ iso: p.message.created_at, tz: p.tz, now: p.now, ...clock }),
    actions: cardBubbleActions(p.card, { actions: p.cards, answered: p.answered }),
  };
}
