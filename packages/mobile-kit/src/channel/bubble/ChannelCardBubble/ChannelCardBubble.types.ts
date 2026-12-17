import type { ChannelCardBubbleProps as SharedCardProps, ChannelCardLines } from '@ab/client-core';

/** The shared card contract (the web kit takes the same). */
export type ChannelCardBubbleProps = SharedCardProps;

export interface CardBubbleView {
  lines: ChannelCardLines;
  words: { open: string };
  /** The glyph's line path (IconLine). */
  path: string;
  /** The glyph badge's fill and ink, in the card's tone. */
  badge: { bg: string; ink: string };
  /** Accept and decline: a request, for the teacher only; null for anyone else. */
  answers: { onAccept: () => void; onDecline: (note?: string) => void } | null;
  opens: boolean;
  /** What a screen reader says for the whole card. */
  label: string;
}
