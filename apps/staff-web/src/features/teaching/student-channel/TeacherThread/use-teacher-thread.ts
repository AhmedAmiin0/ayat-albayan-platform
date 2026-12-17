import { useCardAnswers } from '@/features/teaching/student-channel/use-card-answers';
import { useOpenLesson } from '@/features/teaching/student-channel/use-open-lesson';
import type { TeacherThreadProps } from './TeacherThread.types';

/** The teacher's chat with its lesson bar (banner or call) and the answers to request cards. */
export function useTeacherThread({ studentId }: TeacherThreadProps) {
  const answers = useCardAnswers();
  return {
    refs: { audience: 'teacher', studentId } as const,
    join: useOpenLesson(),
    ...answers,
  };
}
