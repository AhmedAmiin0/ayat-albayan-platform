import type { StatusStyle } from '@ab/money';

export interface CalendarItemFixture {
  id: string;
  starts_at: string;
  ends_at: string;
  name: string;
  look: StatusStyle;
}

const CONFIRMED: StatusStyle = { tone: 'ok', glyph: 'fill' };
const CANCELLED: StatusStyle = { tone: 'bad', glyph: 'struck' };

/** A calendar item at a Riyadh wall time on 1 October 2026: `aCalendarItem('a').at('10:00')`. */
export function aCalendarItem(id: string, built: Partial<CalendarItemFixture> = {}) {
  const item: CalendarItemFixture = {
    id,
    starts_at: '2026-10-01T07:00:00.000Z',
    ends_at: '2026-10-01T07:30:00.000Z',
    name: `Student ${id.toUpperCase()}`,
    look: CONFIRMED,
    ...built,
  };
  return {
    at: (hhmm: string, minutes = 30, date = '2026-10-01') => {
      const start = Date.parse(`${date}T${hhmm}:00+03:00`);
      const ends = new Date(start + minutes * 60_000).toISOString();
      return aCalendarItem(id, {
        ...item,
        starts_at: new Date(start).toISOString(),
        ends_at: ends,
      });
    },
    cancelled: () => aCalendarItem(id, { ...item, look: CANCELLED }),
    build: (): CalendarItemFixture => item,
  };
}
