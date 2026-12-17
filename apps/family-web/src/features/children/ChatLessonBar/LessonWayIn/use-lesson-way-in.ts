import { useQuery } from '@tanstack/react-query';
import { portalJoinTargetQuery } from '@ab/web-kit';
import type { Props } from './LessonWayIn.types';

/** The same way in as a WhatsApp join link (docs/71 Part 3): the server decides the window. */
export function useLessonWayIn({ lessonId }: Pick<Props, 'lessonId'>) {
  return { target: useQuery(portalJoinTargetQuery(lessonId)) };
}
