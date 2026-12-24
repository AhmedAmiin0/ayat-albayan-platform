import type { LessonHolders } from './stand-in.types';

/** The teacher whose lesson it is: kept while a stand-in holds it, else the present one. */
export const isRegularTeacher = (
  teacher: { id: string },
  { regular_teacher_id, teacher_id }: LessonHolders,
): boolean => teacher.id === (regular_teacher_id ?? teacher_id);
