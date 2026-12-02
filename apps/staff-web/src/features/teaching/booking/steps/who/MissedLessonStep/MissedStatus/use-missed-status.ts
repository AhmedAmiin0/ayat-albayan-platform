import type { LessonStatus } from '@ab/catalog';
import { useLessonStatusText } from '@ab/web-kit';

export function useMissedStatus(status: LessonStatus) {
  return useLessonStatusText().chip(status);
}
