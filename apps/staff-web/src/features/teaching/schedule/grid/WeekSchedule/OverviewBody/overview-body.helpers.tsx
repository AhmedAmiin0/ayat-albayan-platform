import type { LessonView, OverviewTeacher } from '@ab/schedule';
import { weekStart } from '@ab/time';
import type { ReactNode } from 'react';
import { LessonWeek } from '@/features/teaching/schedule/calendar';
import { DayBoard } from '@/features/teaching/schedule/grid/DayBoard';
import { WeekGrid } from '@/features/teaching/schedule/grid/WeekGrid';
import type {
  BodyProps,
  ScheduleMode,
} from '@/features/teaching/schedule/grid/WeekSchedule/WeekSchedule.types';
import type { BoardRow } from '@/features/teaching/schedule/overview';

interface Drawn {
  props: BodyProps;
  rows: BoardRow[];
  teachers: OverviewTeacher[];
  shown: LessonView[];
}

/** Each overview style drawn from the same filtered teachers and lessons. */
export const DRAW: Readonly<Partial<Record<ScheduleMode, (d: Drawn) => ReactNode>>> = {
  detailed: ({ props, rows }) => (
    <DayBoard day={props.view.date} rows={rows} now={props.now} onOpen={props.onOpen} />
  ),
  table: ({ props, rows }) => (
    <WeekGrid
      week={weekStart(props.view.date)}
      today={props.today}
      lessons={rows.flatMap((r) => [...r.days.values()].flat())}
      teachers={rows.map((r) => r.teacher)}
      now={props.now}
      onOpen={props.onOpen}
    />
  ),
  calendar: ({ props, teachers, shown }) => (
    <LessonWeek
      lessons={shown}
      date={props.view.date}
      now={props.now}
      windows={teachers.flatMap((x) => x.windows)}
      onOpen={props.onOpen}
      onDay={props.onDay}
    />
  ),
};
