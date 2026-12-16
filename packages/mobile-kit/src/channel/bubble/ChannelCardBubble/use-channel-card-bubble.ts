import { cardLines } from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { useClockCycle } from '../../../lib/clock/clock-store/clock-store';
import { t } from '../../../lib/i18n/i18n';
import { locale } from '../../../lib/i18n/locale';
import { useTheme } from '../../../theme';
import { ICON_PATHS } from '../../../chat-ui/icons/card-paths';
import { CARD_TONES } from './channel-card-bubble.helpers';
import type { ChannelCardBubbleProps } from '@ab/client-core';
import type { CardBubbleView } from './ChannelCardBubble.types';

const FIELDS = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** The card's words in the viewer's zone, its glyph and tone, and this viewer's actions. */
export function useChannelCardBubble(p: ChannelCardBubbleProps): CardBubbleView {
  const { color } = useTheme();
  const cycle = useClockCycle();
  const timeText = (iso: string) =>
    dateClockText(new Date(iso), { tz: p.tz, locale, cycle }, FIELDS);
  const lines = cardLines(p.card, { words: t.studentChannel.cards, timeText });
  const tone = CARD_TONES[lines.tone];
  return {
    lines,
    words: t.studentChannel.cards,
    path: ICON_PATHS[lines.icon],
    badge: { bg: color[tone.bg], ink: color[tone.ink] },
    answers: lines.decides && p.onAccept !== undefined && p.onDecline !== undefined,
    opens: lines.opens && p.onOpen !== undefined,
    label: [t.studentChannel.cards.label, lines.title, lines.detail, p.time]
      .filter(Boolean)
      .join('، '),
  };
}
