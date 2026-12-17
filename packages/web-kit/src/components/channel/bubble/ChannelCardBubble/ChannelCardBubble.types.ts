import type { ChannelCardLines } from '@ab/client-core';
import type { ChatGlyphName } from '@ab/web-kit/components/channel/bubble/ChatGlyph';

export interface CardBubbleView {
  lines: ChannelCardLines;
  /** Accept and decline: a request, for the teacher only. */
  answers: boolean;
  opens: boolean;
  glyph: ChatGlyphName;
  /** The glyph badge's classes in the card's tone. */
  badge: string;
}
