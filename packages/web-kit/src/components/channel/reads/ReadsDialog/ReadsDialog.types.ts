import type { ChannelMessageView } from '@ab/shared';
import type { ChannelRef } from '@ab/web-kit/components/channel/api';

export interface Props {
  refs: ChannelRef;
  message: ChannelMessageView;
  tz: string;
  now: Date;
  onClose: () => void;
}
