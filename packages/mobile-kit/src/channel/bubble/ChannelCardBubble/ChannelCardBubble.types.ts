import type { ChannelCardLines } from '@ab/client-core';
import type { ChannelCard } from '@ab/shared';

export interface ChannelCardBubbleProps {
  card: ChannelCard;
  /** The viewer's zone: every time on the card reads in it. */
  tz: string;
  /** When the card arrived, on the viewer's clock. */
  time: string;
  /** The teacher's answer to a reschedule request; absent for anyone else (no buttons). */
  onAccept?: (() => void) | undefined;
  onDecline?: (() => void) | undefined;
  /** Opens the invited meeting; absent → no button. */
  onOpen?: (() => void) | undefined;
  /** An answer on its way: both answers wait. */
  pending?: boolean | undefined;
}

export interface CardBubbleView {
  lines: ChannelCardLines;
  words: { accept: string; decline: string; open: string };
  /** The glyph's line path (IconLine). */
  path: string;
  /** The glyph badge's fill and ink, in the card's tone. */
  badge: { bg: string; ink: string };
  answers: boolean;
  opens: boolean;
  /** What a screen reader says for the whole card. */
  label: string;
}
