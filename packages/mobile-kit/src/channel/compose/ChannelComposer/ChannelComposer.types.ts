import type { ChannelMessageView } from '@ab/shared';
import type { ChannelRef } from '../../channel-api';

export interface ChannelComposerProps {
  refs: ChannelRef;
  replyTo: ChannelMessageView | null;
  onReplyDone: () => void;
}
