import type { CalendarDayText, CalendarItemText } from '../calendar.types';
import type { CalendarItemFixture } from './calendar-item.builder';

/** Plain words for the kit's own tests and showcases; the apps pass their clock and names. */
export const fixtureText: CalendarItemText<CalendarItemFixture> = {
  time: (item) => item.starts_at.slice(11, 16),
  title: (item) => item.name,
  spoken: (item) => `${item.name} ${item.starts_at.slice(11, 16)}`,
  look: (item) => item.look,
};

export const fixtureDay = (date: string): CalendarDayText => ({
  weekday: date.slice(8),
  number: String(Number(date.slice(8))),
  spoken: `day ${date}`,
  today: date === '2026-10-01',
});

export const fixtureHour = (hour: number): string => `${hour}h`;
