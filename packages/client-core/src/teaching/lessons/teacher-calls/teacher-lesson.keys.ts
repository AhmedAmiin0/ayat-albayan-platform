import { teacherLessonRoutes } from '@ab/schedule';
import { pathKey } from '../../../core/keys';

/** Her week's route key: `all` reaches every cached week, `of` is one window's entry. */
export const teacherLessonKeys = teacherLessonRoutes.lessons.key;

/**
 * What a teacher's lesson write refreshes: her weeks, and the lesson views the web schedule keeps
 * under the /lessons path.
 */
export const TEACHER_LESSON_WRITE_KEYS: readonly (readonly string[])[] = [
  teacherLessonKeys.all,
  pathKey('/lessons'),
];
