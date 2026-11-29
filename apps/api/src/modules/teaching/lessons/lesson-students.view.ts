import { isClosedLesson, type LessonStudentView } from '@ab/schedule';
import type { ViewContext } from './lessons.mapper.types';
import { iso } from './proposals/proposal-view';
import type { LessonRow } from './store/lesson-row';
import { lessonReport, readerWindow } from './store/lesson-report';

/** The makeup booked for this student's miss: not cancelled, not moved (lessons_makeup_of_key). */
function activeMakeup(row: LessonRow, studentId: string): LessonStudentView['makeup'] {
  const m = row.makeups?.find(
    (x) => x.makeup_student_id === studentId && !isClosedLesson(x.status),
  );
  return m ? { lesson_id: m.id, starts_at: iso(m.starts_at) } : null;
}

const orBlank = (value: string | null | undefined): string => value ?? '';

/** The lesson's students, by Arabic name, each with its number, makeup and report state. */
export function toLessonStudents(row: LessonRow, ctx: ViewContext): LessonStudentView[] {
  const reports = readerWindow(ctx);
  return row.lesson_students
    .map((s) => ({
      id: s.student_id,
      code: orBlank(s.student?.code),
      name: orBlank(s.student?.name),
      tz: orBlank(s.student?.tz),
      attendance: s.attendance,
      chargeable: s.chargeable,
      seq: ctx.seq.get(`${row.id}:${s.student_id}`) ?? null,
      makeup: activeMakeup(row, s.student_id),
      report: lessonReport(s.report, reports),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
}
