import { OVERVIEW } from '@/calendar/overview/overview-fixtures';
import { teacherAgendas } from '@/calendar/overview/overview';
import {
  agendaSections,
  ALL,
  linkedDate,
  scheduleAgendas,
} from '@/calendar/screens/DayScheduleScreen/day-schedule.helpers';

const START = OVERVIEW.from.slice(0, 10);

test('linkedDate: only a calendar date from a link opens the screen', () => {
  expect(linkedDate('2026-11-03')).toBe('2026-11-03');
  expect(linkedDate('tomorrow')).toBeUndefined();
  expect(linkedDate('')).toBeUndefined();
  expect(linkedDate(undefined)).toBeUndefined();
});

test('scheduleAgendas: nothing before the overview loads; the week view starts at the week', () => {
  const now = new Date();
  const args = { date: START, start: START, tz: 'Asia/Riyadh', filter: ALL, now };
  expect(scheduleAgendas(undefined, { ...args, view: 'day' })).toEqual([]);
  const week = { start: START, tz: args.tz, view: 'week' as const, filter: ALL, now };
  expect(scheduleAgendas(OVERVIEW, { ...args, view: 'week' })).toEqual(
    teacherAgendas(OVERVIEW, week),
  );
  const day = { ...week, start: args.date, view: 'day' as const };
  expect(scheduleAgendas(OVERVIEW, { ...args, view: 'day' })).toEqual(teacherAgendas(OVERVIEW, day));
});

test('agendaSections: one section per teacher, holding its items', () => {
  const agendas = teacherAgendas(OVERVIEW, {
    start: START, tz: 'Asia/Riyadh', view: 'week', filter: ALL, now: new Date(),
  });
  const sections = agendaSections(agendas);
  expect(sections.map((x) => x.key)).toEqual(agendas.map((a) => a.teacher.id));
  expect(sections.map((x) => x.data)).toEqual(agendas.map((a) => a.items));
});
