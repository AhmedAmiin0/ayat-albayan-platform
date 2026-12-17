import { cardLines } from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { useClock } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { CARD_BADGE, CARD_GLYPH, CARD_TONE } from './channel-card-bubble.helpers';
import type { ChannelCardBubbleProps } from '@ab/client-core';
import type { CardBubbleView } from './ChannelCardBubble.types';

const FIELDS = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** The card's words in the viewer's zone and clock, and which of its actions this viewer has. */
export function useChannelCardBubble(p: ChannelCardBubbleProps): CardBubbleView {
  const clock = useClock();
  const timeText = (iso: string) => dateClockText(new Date(iso), { tz: p.tz, ...clock }, FIELDS);
  const lines = cardLines(p.card, { words: t.studentChannel.cards, timeText });
  const answers = lines.decides && p.onAccept !== undefined && p.onDecline !== undefined;
  const opens = lines.opens && p.onOpen !== undefined;
  const glyph = CARD_GLYPH[lines.icon];
  return { lines, answers, opens, glyph, badge: cn(CARD_BADGE, CARD_TONE[lines.tone]) };
}
