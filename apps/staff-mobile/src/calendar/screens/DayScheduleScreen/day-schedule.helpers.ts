import type { ScheduleView } from '@ab/client-core';
import type { ScheduleOverview } from '@ab/schedule';
import {
  teacherAgendas,
  type TeacherAgenda,
  type TeacherFilter,
} from '@/calendar/overview/overview';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const ALL: TeacherFilter = { program: 'all', gender: 'all' };

/** A deep link's date opens the screen only when it is a calendar date. */
export const linkedDate = (initialDate?: string): string | undefined =>
  initialDate && DATE.test(initialDate) ? initialDate : undefined;

interface AgendaArgs {
  date: string;
  start: string;
  tz: string;
  view: ScheduleView;
  filter: TeacherFilter;
  now: Date;
}

/** The day view starts at the picked date, the week view at its week's start. */
export function scheduleAgendas(data: ScheduleOverview | undefined, a: AgendaArgs) {
  if (!data) return [];
  const from = a.view === 'day' ? a.date : a.start;
  const { tz, view, filter, now } = a;
  return teacherAgendas(data, { start: from, tz, view, filter, now });
}

/** One list section per teacher, keyed by the teacher. */
export const agendaSections = (agendas: TeacherAgenda[]) =>
  agendas.map((agenda) => ({ key: agenda.teacher.id, agenda, data: agenda.items }));
