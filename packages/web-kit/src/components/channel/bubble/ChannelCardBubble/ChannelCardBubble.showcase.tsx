import type { ChannelCard } from '@ab/shared';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { ChannelCardBubble } from './ChannelCardBubble';

const ID = 'b1000000-0000-4000-8000-000000000001';
const AT = '2026-12-16T18:00:00.000Z';
const noop = () => undefined;

const CARDS: readonly ChannelCard[] = [
  { type: 'reschedule_answer', request_id: ID, lesson_id: ID, accepted: true, starts_at: AT },
  { type: 'reschedule_answer', request_id: ID, lesson_id: ID, accepted: false, starts_at: AT },
  { type: 'lesson_started', lesson_id: ID, ends_at: AT },
  { type: 'lesson_ended', lesson_id: ID, minutes: 45 },
  { type: 'lesson_resource', resource_id: ID, lesson_id: ID, kind: 'voice' },
];
const REQUEST: ChannelCard = {
  ...{ type: 'reschedule_request', request_id: ID, lesson_id: ID, proposed_starts_at: AT },
};
const INVITE: ChannelCard = { type: 'meeting_invite', meeting_id: ID, starts_at: null };

/**
 * Every card at 360 px in RTL and LTR, light and dark: the teacher's request with its two 44 px
 * answers (one waiting), the answers, the lesson's start and end, a resource and an invite that
 * opens. Each card is a labelled region; nothing moves, so reduced motion changes nothing.
 */
export function ChannelCardBubbleShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-2 bg-raised p-3"
        >
          <ChannelCardBubble card={REQUEST} tz="Africa/Cairo" time="5:00 م" {...answers} />
          <ChannelCardBubble card={REQUEST} tz="Africa/Cairo" time="5:00 م" {...answers} pending />
          {CARDS.map((card, i) => (
            <ChannelCardBubble key={i} card={card} tz="Asia/Riyadh" time="6:00 م" />
          ))}
          <ChannelCardBubble card={INVITE} tz="Asia/Riyadh" time="6:05 م" onOpen={noop} />
        </section>
      ))}
    </div>
  );
}

const answers = { onAccept: noop, onDecline: noop };
