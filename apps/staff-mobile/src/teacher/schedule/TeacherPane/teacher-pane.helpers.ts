import type { LessonView } from '@ab/schedule';
import { teacherName } from '@ab/schedule';
import { locale } from '@ab/mobile-kit';
import { heldReportChip } from '@/core/lib/reports';
import { calendarProps } from '@/calendar';
import type { TeacherPaneProps } from './TeacherPane.types';

/** Her own name: the spoken block names the teacher as for the other roles. */
const ownName = (lesson: LessonView): string => teacherName(lesson.teacher, locale);

/** Her week's and month's calendar from her own lessons; a block opens her lesson sheet. */
export const ownCalendar = (s: TeacherPaneProps['s']) =>
  calendarProps(s, {
    read: s.lessons,
    lessons: s.shown,
    teacher: ownName,
    word: heldReportChip(s.now),
  });
