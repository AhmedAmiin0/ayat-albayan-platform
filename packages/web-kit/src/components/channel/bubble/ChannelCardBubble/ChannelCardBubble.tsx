import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';
import { RequestAnswer } from '@ab/web-kit/components/channel/bubble/RequestAnswer';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { CARD_SHELL } from './channel-card-bubble.helpers';
import type { ChannelCardBubbleProps } from './ChannelCardBubble.types';
import { useChannelCardBubble } from './use-channel-card-bubble';

/**
 * A lesson flow card (docs/72 Part 7): a centred notice from the academy, never a person's
 * bubble, with its glyph, title, one detail line and the actions this viewer has. A group named
 * by its own title, so a list of cards reads apart.
 */
export function ChannelCardBubble(p: ChannelCardBubbleProps) {
  const { lines, answers, opens, glyph, badge } = useChannelCardBubble(p);
  return (
    <div role="group" aria-label={lines.title} className={CARD_SHELL}>
      <div className="flex items-start gap-2.5">
        <span className={badge}>
          <ChatGlyph name={glyph} />
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="font-bold text-ink">{lines.title}</p>
          {lines.detail && <p className="text-ink-2">{lines.detail}</p>}
        </div>
        <time className="text-2xs text-ink-3">{p.time}</time>
      </div>
      {answers && <RequestAnswer {...answers} pending={p.pending} />}
      {opens && (
        <Button size="sm" variant="secondary" onClick={p.onOpen}>
          {t.studentChannel.cards.open}
        </Button>
      )}
    </div>
  );
}
