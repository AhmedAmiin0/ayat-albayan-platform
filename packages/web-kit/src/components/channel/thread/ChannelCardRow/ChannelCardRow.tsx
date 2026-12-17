import { ChannelCardBubble } from '@ab/web-kit/components/channel/bubble/ChannelCardBubble';
import { rowAttrs } from '@ab/web-kit/components/channel/bubble/jump';
import type { ChannelCardRowProps } from './ChannelCardRow.types';
import { useChannelCardRow } from './use-channel-card-row';

/** A card in the thread: centred, no menu, no ticks (the academy sent it, not a person). */
export function ChannelCardRow(p: ChannelCardRowProps) {
  const { time, actions } = useChannelCardRow(p);
  return (
    <li {...rowAttrs(p.message.id)} className="flex justify-center py-1">
      <ChannelCardBubble card={p.card} tz={p.tz} time={time} {...actions} />
    </li>
  );
}
