import { cardBubbleActions, channelTimeText } from '@ab/client-core';
import { useClockCycle } from '../../../lib/clock/clock-store/clock-store';
import { locale } from '../../../lib/i18n/locale';
import type { ChannelCardRowProps, ChannelCardRowView } from './ChannelCardRow.types';

/** When the card arrived, on the viewer's clock (as a bubble's time), and its buttons. */
export function useChannelCardRow(p: ChannelCardRowProps): ChannelCardRowView {
  const cycle = useClockCycle();
  return {
    time: channelTimeText({ iso: p.message.created_at, ...p.clock, locale, cycle }),
    actions: cardBubbleActions(p.card, p.cards),
  };
}
