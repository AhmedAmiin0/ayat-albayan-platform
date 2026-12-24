import type { LessonView } from '@ab/schedule';
import { teacherName } from '@ab/schedule';
import { locale } from '@ab/mobile-kit';

/** Her own name: the spoken block names the teacher as for the other roles. */
export const ownName = (lesson: LessonView): string => teacherName(lesson.teacher, locale);
