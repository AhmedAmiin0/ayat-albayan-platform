import { useNextLesson } from '@/features/next-lesson/use-next-lesson';

export function useLessonScreen(studentId: string) {
  const { next, now, lessons } = useNextLesson(studentId);
  return { next, now, prepare: lessons.data?.prepare ?? null };
}
