import type { ChannelMessageView } from '@ab/shared';
import type { ChatGlyphName } from '@ab/web-kit/components/channel/bubble/ChatGlyph';

export interface Tick {
  glyph: ChatGlyphName;
  tone: string;
  label: string;
}

export interface Props {
  message: ChannelMessageView;
  /** The time on the viewer's clock (channelTimeText). */
  time: string;
}
