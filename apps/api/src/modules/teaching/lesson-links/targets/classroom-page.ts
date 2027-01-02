/** The classroom's web page of a lesson, which asks for a sign-in. */
export const classroomPage = (origin: string, lessonId: string): string =>
  `${origin}/classroom/${lessonId}`;
