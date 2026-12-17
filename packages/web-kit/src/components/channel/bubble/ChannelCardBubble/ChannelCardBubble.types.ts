import type { ChannelCardBubbleProps as SharedCardProps, ChannelCardLines } from '@ab/client-core';
import type { ChatGlyphName } from '@ab/web-kit/components/channel/bubble/ChatGlyph';

/** The shared card contract (the phone kit takes the same). */
export type ChannelCardBubbleProps = SharedCardProps;

export interface CardBubbleView {
  lines: ChannelCardLines;
  /** Accept and decline: a request, for the teacher only; null for anyone else. */
  answers: { onAccept: () => void; onDecline: (note?: string) => void } | null;
  opens: boolean;
  glyph: ChatGlyphName;
  /** The glyph badge's classes in the card's tone. */
  badge: string;
}
