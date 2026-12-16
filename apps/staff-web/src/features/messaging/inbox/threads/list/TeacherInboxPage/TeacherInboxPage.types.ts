import type { InboxSearch } from '@/features/messaging/inbox/shared/search';

export interface TeacherInboxPageProps {
  /** The list's URL state; its `phone` is ignored, the path names the chat. */
  search: InboxSearch;
  /** The open chat's thread ref (`/teacher/chats/<ref>`); none on `/teacher/inbox`. */
  chatRef?: string | undefined;
}
