import type { ChannelMessageView } from '@ab/shared';
import type { useBubbleEditing } from '@ab/web-kit/components/channel/edit/use-bubble-editing';

export interface Props {
  message: ChannelMessageView;
  /** The same sender again, nothing between: no name line. */
  followUp: boolean;
  tools: ReturnType<typeof useBubbleEditing>;
  /** The time on the viewer's clock. */
  time: string;
}
