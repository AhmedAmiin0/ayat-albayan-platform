import { ChannelCardBubble } from '../../bubble/ChannelCardBubble';
import type { ChannelCardRowProps } from './ChannelCardRow.types';
import { useChannelCardRow } from './use-channel-card-row';

/** A card in the thread: no menu, no swipe, no ticks (the academy sent it, not a person). */
export function ChannelCardRow(p: ChannelCardRowProps) {
  const { time, actions } = useChannelCardRow(p);
  return <ChannelCardBubble card={p.card} tz={p.clock.tz} time={time} {...actions} />;
}
