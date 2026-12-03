import type { ForwardListProps } from '@/features/messaging/inbox/messages/forward/ForwardList';
import type { ListState as ForwardListState } from '@ab/client-core';

export interface ForwardBodyProps extends ForwardListProps {
  state: ForwardListState;
}
