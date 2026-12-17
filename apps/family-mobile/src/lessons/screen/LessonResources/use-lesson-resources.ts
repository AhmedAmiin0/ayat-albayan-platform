import { useLessonResources as useResourcesRead } from '@/portal';
import type { LessonResourcesProps } from './LessonResources.types';

export function useLessonResources({ studentId, lessonId }: LessonResourcesProps) {
  return { read: useResourcesRead(studentId, lessonId) };
}
