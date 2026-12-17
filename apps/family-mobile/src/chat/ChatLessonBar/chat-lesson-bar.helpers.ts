import { openAlert } from '@/nav';

/**
 * Into the lesson the way a lesson-started push goes: the in-app room while lessons open in the
 * app, else the child's page with its way in.
 */
export const enterLesson = (studentId: string, lessonId: string): void =>
  openAlert({ screen: 'live', studentId, lessonId });
