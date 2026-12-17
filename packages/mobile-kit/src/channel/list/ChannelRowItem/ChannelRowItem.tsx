import { menuOffers, offersAny } from '@ab/client-core';
import { View } from 'react-native';
import { DayChip } from '../../../chat-ui/days/DayChip';
import { ChannelBubble } from '../../bubble/ChannelBubble';
import { ChannelCardRow } from '../ChannelCardRow';
import { UnreadBand } from '../UnreadBand';
import type { ChannelRowItemProps } from './ChannelRowItem.types';

/**
 * One row: its day chip, the unread band, the bubble with the gestures its offers allow, the air
 * over it by the ChatX rhythm (4pt same side, 8pt a side change, 0 under a chip).
 */
export function ChannelRowItem(props: ChannelRowItemProps) {
  const { row, audience, mode, clock, lit, actions, cards } = props;
  const m = row.message;
  const offers = menuOffers({ audience, mode, message: m, now: clock.now });
  return (
    <View style={{ paddingTop: row.space }}>
      {row.opensDay ? <DayChip label={row.dayText} /> : null}
      {row.unread === null ? null : <UnreadBand count={row.unread} />}
      {m.card ? (
        <ChannelCardRow message={m} card={m.card} clock={clock} cards={cards} />
      ) : (
        <ChannelBubble
          message={m}
          tz={clock.tz}
          now={clock.now}
          highlight={lit}
          followUp={row.followUp}
          onLongPress={offersAny(offers) ? () => actions.onHold(m, offers) : undefined}
          onReply={offers.reply ? () => actions.onReply(m) : undefined}
          onReads={offers.reads ? () => actions.onReads(m) : undefined}
          onJump={actions.onJump}
        />
      )}
    </View>
  );
}
