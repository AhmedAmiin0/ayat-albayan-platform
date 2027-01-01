import type { PortalLesson, PortalLessons } from '@ab/shared';
import type { QueryClient } from '@tanstack/react-query';
import { portal } from './api';

interface LessonOf {
  studentId: string;
  lessonId: string;
}

const lessonIn = (
  read: PortalLessons | undefined,
  { lessonId }: LessonOf,
): PortalLesson | undefined => read?.lessons.find((lesson) => lesson.id === lessonId);

/** The lesson as last read; undefined when it was not in that answer or there is none. */
export const cachedLesson = (client: QueryClient, of: LessonOf): PortalLesson | undefined =>
  lessonIn(client.getQueryData(portal.portalLessonsQuery(of.studentId).queryKey), of);

/** The lesson as the server answers now, one try: its way in and link change around its start. */
export const freshLesson = async (
  client: QueryClient,
  of: LessonOf,
): Promise<PortalLesson | undefined> => {
  const lessons = portal.portalLessonsQuery(of.studentId);
  return lessonIn(await client.query({ ...lessons, staleTime: 0, retry: false }), of);
};
