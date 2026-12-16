import type { ChannelCard } from '@ab/shared';
import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { ChannelCardBubble } from './ChannelCardBubble';

const ID = 'b1000000-0000-4000-8000-000000000001';
const AT = '2026-12-16T18:00:00.000Z';
const noop = () => undefined;
const answers = { onAccept: noop, onDecline: noop };

const CARDS: readonly ChannelCard[] = [
  { type: 'reschedule_answer', request_id: ID, lesson_id: ID, accepted: true, starts_at: AT },
  { type: 'reschedule_answer', request_id: ID, lesson_id: ID, accepted: false, starts_at: AT },
  { type: 'lesson_started', lesson_id: ID, ends_at: AT },
  { type: 'lesson_ended', lesson_id: ID, minutes: 45 },
  { type: 'lesson_resource', resource_id: ID, lesson_id: ID, kind: 'file' },
];
const REQUEST: ChannelCard = {
  ...{ type: 'reschedule_request', request_id: ID, lesson_id: ID, proposed_starts_at: AT },
};
const INVITE: ChannelCard = { type: 'meeting_invite', meeting_id: ID, starts_at: null };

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
