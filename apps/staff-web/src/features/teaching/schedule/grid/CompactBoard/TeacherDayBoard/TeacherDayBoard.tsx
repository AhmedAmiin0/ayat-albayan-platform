import { Fragment } from 'react';
import { t, teacherLabel } from '@ab/web-kit';
import { byTeacher } from './by-teacher';
import type { DayLesson, TeacherDayBoardProps } from './TeacherDayBoard.types';

/**
 * The compact day (the admin's compact view, the sales schedule): a row per teacher with lessons,
 * the name and count at the start and the day's lessons beside it, without the availability
 * track or free gaps.
 */
export function TeacherDayBoard<L extends DayLesson>({
  lessons,
  children,
}: TeacherDayBoardProps<L>) {
  const rows = byTeacher(lessons);
  return (
    <section aria-label={t.schedule.dayBoard} className="border-t border-rule">
      {rows.map((row) => (
        <section
          key={row.teacher.id}
          aria-label={teacherLabel(row.teacher)}
          className="grid gap-x-4 gap-y-2 border-b border-rule py-3 md:grid-cols-[184px_minmax(0,1fr)]"
        >
          <div className="grid content-start gap-0.5">
            <h2 className="font-semibold">{teacherLabel(row.teacher)}</h2>
            <span className="text-xs text-ink-3 tabular-nums">
              {t.sales.academySchedule.lessonsCount.replace('{n}', String(row.lessons.length))}
            </span>
          </div>
          <ul className="flex flex-wrap gap-2">
            {row.lessons.map((lesson) => (
              <Fragment key={lesson.id}>{children(lesson)}</Fragment>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
