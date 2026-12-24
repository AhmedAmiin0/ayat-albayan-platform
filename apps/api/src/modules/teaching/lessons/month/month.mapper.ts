import { scheduleMonthSchema, type ScheduleMonth } from '@ab/schedule';
import { asResponse } from '@/common/http/returns';
import type { LessonWindow } from '@/modules/teaching/lessons/lessons.repo';
import type { MonthLessonRow, MonthTeacherRow } from './month.repo';

const toMonthLesson = (row: MonthLessonRow) => ({
    id: row.id,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: row.status,
    teacher_id: row.teacher_id,
    trial: row.rule?.package === 'trial',
    makeup: row.makeup_of_id !== null,
    students: row.lesson_students.flatMap(({ student }) =>
      student ? [{ id: student.id, name: student.name }] : [],
    ),
});

export function toMonth(o: {
  window: LessonWindow;
  teachers: MonthTeacherRow[];
  lessons: MonthLessonRow[];
}): ScheduleMonth {
  return asResponse(scheduleMonthSchema, {
    from: o.window.from.toISOString(),
    to: o.window.to.toISOString(),
    teachers: o.teachers,
    lessons: o.lessons.map(toMonthLesson),
  });
}
