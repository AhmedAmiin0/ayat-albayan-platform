import type { ChatListRef } from '@ab/shared';

export interface ThreadListsSheetProps {
  phone: string;
  /** The lists this chat is in (the thread detail's `lists`). */
  member: readonly ChatListRef[];
  open: boolean;
  onClose: () => void;
}
