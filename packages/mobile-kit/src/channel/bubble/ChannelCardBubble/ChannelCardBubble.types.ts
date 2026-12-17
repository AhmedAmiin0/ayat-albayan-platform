import type { ChannelCardLines } from '@ab/client-core';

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
