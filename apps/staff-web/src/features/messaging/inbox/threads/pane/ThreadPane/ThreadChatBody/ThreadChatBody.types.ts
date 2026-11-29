import type { ReactNode } from 'react';
import type { ThreadChatView } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadPane.types';

export interface ThreadChatBodyProps {
  view: ThreadChatView;
  actions: ReactNode;
}
