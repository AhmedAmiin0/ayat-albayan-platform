import { CHANNEL_CARD_SAMPLES } from '@ab/client-core';
import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { ChannelCardBubble } from './ChannelCardBubble';

const noop = () => undefined;
const answers = { onAccept: noop, onDecline: noop };
const { answers: CARDS, request: REQUEST, invite: INVITE } = CHANNEL_CARD_SAMPLES;

/**
 * Every card in the current scheme (flip the device to dark), with an LTR row: the teacher's
 * request with its two 48pt answers (one waiting), the answers, the lesson's start and end, a
 * resource and an invite that opens. Each card reads whole as one text; nothing animates.
 */
export function ChannelCardBubbleShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[2], padding: space[4], backgroundColor: color.margin }}>
      <ChannelCardBubble card={REQUEST} tz="Africa/Cairo" time="5:00 م" {...answers} />
      <ChannelCardBubble card={REQUEST} tz="Africa/Cairo" time="5:00 م" {...answers} pending />
      {CARDS.map((card, i) => (
        <ChannelCardBubble key={i} card={card} tz="Asia/Riyadh" time="6:00 م" />
      ))}
      <ChannelCardBubble card={INVITE} tz="Asia/Riyadh" time="6:05 م" onOpen={noop} />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <ChannelCardBubble card={CARDS[2] ?? INVITE} tz="Asia/Riyadh" time="6:00 PM" />
      </View>
    </View>
  );
}
