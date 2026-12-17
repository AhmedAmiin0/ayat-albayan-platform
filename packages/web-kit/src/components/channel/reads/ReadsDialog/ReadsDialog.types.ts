import type { ChannelMessageView } from '@ab/shared';
import type { ChannelRef } from '@ab/client-core';

export interface Props {
  refs: ChannelRef;
  message: ChannelMessageView;
  tz: string;
  now: Date;
  onClose: () => void;
}
