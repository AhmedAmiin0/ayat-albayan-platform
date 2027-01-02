import type { LessonView, OverviewTeacher, OverviewTimeOff } from '@ab/schedule';

type AgendaTeacher = Pick<
  OverviewTeacher,
  'display_name_ar' | 'display_name_en' | 'tz' | 'time_off'
>;

export interface AgendaRow {
  id: string;
  /** Absent when the rows come from the lessons alone, which know no days off. */
  teacher: AgendaTeacher | null;
  name: string;
  days: ReadonlyMap<string, readonly LessonView[]>;
  photo?: string | null | undefined;
}

export interface WeekAgendaProps {
  days: readonly string[];
  today: string;
  rows: readonly AgendaRow[];
  onOpen: (lesson: LessonView) => void;
}

/** Days off that touch one day. */
export interface AgendaAway {
  off: OverviewTimeOff;
  /** Beside a day it takes only a part of, the note gives the days or hours too. */
  daysOf: AgendaTeacher | undefined;
}

/** What one row has on one day. */
export interface DayEntry {
  row: AgendaRow;
  lessons: readonly LessonView[];
  away: readonly AgendaAway[];
}
