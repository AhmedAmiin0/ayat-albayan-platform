import { ErrorState, SkeletonCard, t } from '@ab/mobile-kit';
import { TeacherChatForm } from './TeacherChatForm';
import { useTeacherChatPanel } from './use-teacher-chat-panel';

/** docs/71 Part 2: teachers talk to families in the app or on WhatsApp, from a chosen number. */
export function TeacherChatPanel() {
  const v = useTeacherChatPanel();
  return (
    <>
      {v.loading ? <SkeletonCard /> : null}
      {v.failed ? <ErrorState message={t.teacherChatAdmin.loadError} onRetry={v.retry} /> : null}
      {v.view ? <TeacherChatForm view={v.view} /> : null}
    </>
  );
}
