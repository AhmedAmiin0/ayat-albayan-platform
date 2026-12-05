import type { ReactNode } from 'react';
import { ThreadModeProvider } from '@/inbox';
import { NotLinkedScreen } from '@/teacher/screens/NotLinkedScreen';
import { isNotLinked } from '@/teacher/lib/queries';
import { useTeacherMe } from '@/core/lib/query/use-teacher-me';

/**
 * What every teacher screen runs inside, her tabs and her chat above them ((teacher-chat)): the
 * shared chat screens in teacher mode (her threads, no admin actions). A login with no teachers row
 * (404 `teacher_not_linked`) gets one screen that says so, and sign-out.
 */
export function TeacherScope({ children }: { children: ReactNode }) {
  const me = useTeacherMe();
  const teacherId = me.data?.id ?? '';
  const mode = { kind: 'teacher', teacherId } as const;
  if (!me.data && isNotLinked(me.error)) return <NotLinkedScreen />;
  return (
    <ThreadModeProvider value={mode}>
      {children}
    </ThreadModeProvider>
  );
}
