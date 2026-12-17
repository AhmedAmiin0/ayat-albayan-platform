import type { ChannelMessageView } from '@ab/shared';
import type { ChannelRef } from '@ab/client-core';

export interface ChannelComposerProps {
  refs: ChannelRef;
  replyTo: ChannelMessageView | null;
  onReplyDone: () => void;
}
