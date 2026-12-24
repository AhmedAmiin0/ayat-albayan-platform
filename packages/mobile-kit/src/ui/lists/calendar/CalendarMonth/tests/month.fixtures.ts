import { monthDays } from '@ab/client-core';
import { aCalendarItem } from '../../testing/calendar-item.builder';
import type { CalendarItemFixture } from '../../testing/calendar-item.types';
import { fixtureDay, fixtureText } from '../../testing/calendar-text';

/** Four lessons on Thursday 1 October 2026 (one cancelled), one on the 15th. */
export const LESSONS: CalendarItemFixture[] = [
  aCalendarItem('a').at('10:00').build(),
  aCalendarItem('b').at('11:00').cancelled().build(),
  aCalendarItem('c').at('12:00').build(),
  aCalendarItem('d').at('13:00').build(),
  aCalendarItem('e').at('10:00', 30, '2026-10-15').build(),
];

export const monthOf = (rows: number, lessons: readonly CalendarItemFixture[] = LESSONS) =>
  monthDays({ date: '2026-10-01', today: '2026-10-01', lessons, zone: 'Asia/Riyadh', rows });

export const handlers = () => ({ onDay: jest.fn(), onRows: jest.fn() });

export const words = { text: fixtureText, day: fixtureDay };
