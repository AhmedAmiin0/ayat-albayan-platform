import type { ChannelMessageView } from '@ab/shared';

export interface Props {
  to: ChannelMessageView;
  onCancel: () => void;
}
