import { usePortalLesson } from '@ab/web-kit/portal/recordings/use-recordings';
import type { Props } from './LessonPage.types';

export function useLessonPage({ student, lessonId }: Pick<Props, 'student' | 'lessonId'>) {
  const query = usePortalLesson({ studentId: student.id, lessonId });
  return { query, loaded: query.data !== undefined };
}
