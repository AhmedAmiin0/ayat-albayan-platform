import type { ChannelCardActions, ChannelRef } from '@ab/client-core';
import type { useChannel } from '../../channel-api';
import type { RowActions } from '../ChannelRowItem';

export interface ChannelListProps {
  refs: ChannelRef;
  cards?: ChannelCardActions | undefined;
  query: ReturnType<typeof useChannel>;
  mode: 'write' | 'read' | 'closed';
  actions: Omit<RowActions, 'onJump'>;
  /** The message whose menu is open: lit while it is. */
  heldId: string | null;
}
