import { weekGrid } from '@ab/client-core';
import { periodDays } from '@ab/schedule';
import { aCalendarItem } from '../../testing/calendar-item.builder';
import type { CalendarItemFixture } from '../../testing/calendar-item.types';
import { fixtureDay, fixtureHour, fixtureText } from '../../testing/calendar-text';

export const DATES = periodDays('week', '2026-10-01');
export const NOW = new Date('2026-10-01T08:15:00.000Z');

/** A lone lesson, a cancelled one, and two at the same time on Thursday 1 October. */
export const LESSONS: CalendarItemFixture[] = [
  aCalendarItem('a').at('10:00', 60).build(),
  aCalendarItem('b').at('13:00', 30).cancelled().build(),
  aCalendarItem('c').at('16:00', 30).build(),
  aCalendarItem('d').at('16:00', 45).build(),
];

export const weekOf = (lessons: readonly CalendarItemFixture[]) =>
  weekGrid({ lessons, dates: DATES, zone: 'Asia/Riyadh', maxColumns: 1, now: NOW });

export const handlers = () => ({
  onItem: jest.fn(),
  onGroup: jest.fn(),
  onDay: jest.fn(),
});

export const words = {
  text: fixtureText,
  day: fixtureDay,
  hour: fixtureHour,
  group: (o: { items: readonly CalendarItemFixture[] }) => `${o.items.length} together`,
};
