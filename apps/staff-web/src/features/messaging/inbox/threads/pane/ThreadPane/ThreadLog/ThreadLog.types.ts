import type { ThreadChatView } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadPane.types';

export interface ThreadLogProps {
  view: ThreadChatView;
  fill: 'shell' | 'phone';
}
