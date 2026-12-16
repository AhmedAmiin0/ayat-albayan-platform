import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { CARD_SHELL } from './channel-card-bubble.helpers';
import type { ChannelCardBubbleProps } from './ChannelCardBubble.types';
import { useChannelCardBubble } from './use-channel-card-bubble';

/**
 * A lesson flow card (docs/72 Part 7): a centred notice from the academy, never a person's
 * bubble, with its glyph, title, one detail line and the actions this viewer has.
 */
export function ChannelCardBubble(p: ChannelCardBubbleProps) {
  const { lines, answers, opens, glyph, badge } = useChannelCardBubble(p);
  return (
    <section aria-label={t.studentChannel.cards.label} className={CARD_SHELL}>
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
      {answers && (
        <div className="flex gap-2">
          <Button size="sm" className="flex-1" disabled={p.pending} onClick={p.onAccept}>
            {t.studentChannel.cards.accept}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="flex-1"
            disabled={p.pending}
            onClick={p.onDecline}
          >
            {t.studentChannel.cards.decline}
          </Button>
        </div>
      )}
      {opens && (
        <Button size="sm" variant="secondary" onClick={p.onOpen}>
          {t.studentChannel.cards.open}
        </Button>
      )}
    </section>
  );
}
