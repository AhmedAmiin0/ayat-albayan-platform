import type { ChannelRef, useChannel } from '../../channel-api';
import type { RowActions } from '../ChannelRowItem';

export interface ChannelListProps {
  refs: ChannelRef;
  query: ReturnType<typeof useChannel>;
  mode: 'write' | 'read' | 'closed';
  actions: Omit<RowActions, 'onJump'>;
  /** The message whose menu is open: lit while it is. */
  heldId: string | null;
}
