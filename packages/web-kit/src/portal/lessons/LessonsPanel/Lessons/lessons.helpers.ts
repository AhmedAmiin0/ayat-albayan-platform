import type { PortalLesson, PortalLessons } from '@ab/shared';

export const shownLessons = (lessons: PortalLessons, skip: PortalLesson | null): PortalLesson[] =>
  lessons.lessons.filter((lesson) => lesson.id !== skip?.id);
