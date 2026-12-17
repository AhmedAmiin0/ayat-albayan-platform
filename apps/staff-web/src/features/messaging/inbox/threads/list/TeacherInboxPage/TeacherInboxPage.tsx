import { InboxPage } from '@/features/messaging/inbox/threads/list/InboxPage';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { TeacherPageGate } from '@/features/teaching/teacher';
import type { TeacherInboxPageProps } from './TeacherInboxPage.types';
import { useTeacherInboxPage } from './use-teacher-inbox-page';

/** The teacher's WhatsApp chats: open only in WhatsApp mode (teacherPageOn 'chats'). */
export function TeacherInboxPage(props: TeacherInboxPageProps) {
  const page = useTeacherInboxPage(props);
  return (
    <TeacherPageGate page="chats">
      <InboxModeContext.Provider value="teacher">
        <InboxPage search={page.search} onSearch={page.onSearch} />
      </InboxModeContext.Provider>
    </TeacherPageGate>
  );
}
