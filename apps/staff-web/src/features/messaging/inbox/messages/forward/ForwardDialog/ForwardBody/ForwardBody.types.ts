import type { ForwardListProps } from '@/features/messaging/inbox/messages/forward/ForwardList';
import type { ForwardListState } from '@/features/messaging/inbox/messages/forward/forward-list-state';

export interface ForwardBodyProps extends ForwardListProps {
  state: ForwardListState;
}
