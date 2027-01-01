import type { LessonView } from '@ab/schedule';
import { teacherName } from '@ab/schedule';
import { locale } from '@ab/mobile-kit';

/** A week block's teacher in the UI language. */
export const lessonTeacher = (lesson: LessonView): string => teacherName(lesson.teacher, locale);
