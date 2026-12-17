import type { ChannelMessageView } from '@ab/shared';
import type { useBubbleEditing } from '@ab/web-kit/components/channel/edit/use-bubble-editing';

export interface Props {
  message: ChannelMessageView;
  tools: ReturnType<typeof useBubbleEditing>;
}
