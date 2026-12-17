import { useNavigate } from '@tanstack/react-router';
import { useId } from 'react';
import { t } from '@ab/web-kit';
import type { StudentChatLinkProps } from './StudentChatLink.types';

/** Her chat with this student's family, on the messages page that already holds it. */
export function useStudentChatLink({ studentId }: StudentChatLinkProps) {
  const navigate = useNavigate();
  return {
    words: t.teacherLessonPanel.chat,
    headingId: useId(),
    open: () => void navigate({ to: '/teacher/messages', search: { student: studentId } }),
  };
}
