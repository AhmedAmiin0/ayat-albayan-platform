import { CHANNEL_CARD_SAMPLES } from '@ab/client-core';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { ChannelCardBubble } from './ChannelCardBubble';

const noop = () => undefined;
const { answers: CARDS, request: REQUEST, invite: INVITE } = CHANNEL_CARD_SAMPLES;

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
