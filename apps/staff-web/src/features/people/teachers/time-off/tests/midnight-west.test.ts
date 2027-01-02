import { locale } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { OFF } from '@/features/people/teachers/time-off/testing/leave.fixtures';
import {
  editedTimeOffBody,
  formatTimeOff,
  shownDraftOf,
  toTimeOffBody,
  wholeDaysZone,
} from '@/features/people/teachers/time-off/time-off';

// Behind UTC a midnight the clocks skip is written as 23:00 of the day before, so a leave that ends
// with that day ends at 23:00 of it, and one that begins with it begins at 23:00 of the day before.

interface Zone {
  tz: string;
  /** The day without a midnight and those around it. */
  before: string;
  eve: string;
  day: string;
  after: string;
}
const ZONES: Zone[] = [
  {
    tz: 'America/Santiago',
    before: '2027-09-03',
    eve: '2027-09-04',
    day: '2027-09-05',
    after: '2027-09-06',
  },
  {
    tz: 'America/Havana',
    before: '2027-03-12',
    eve: '2027-03-13',
    day: '2027-03-14',
    after: '2027-03-15',
  },
  {
    tz: 'Atlantic/Azores',
    before: '2027-03-26',
    eve: '2027-03-27',
    day: '2027-03-28',
    after: '2027-03-29',
  },
];

const zonesOf = (tz: string) => ({ tz, readerTz: 'Africa/Cairo' });

/** A leave as the form writes the days of the teacher. */
function leave(from: string, to: string, tz: string) {
  const made = toTimeOffBody({ from, to, reason: '' }, tz);
  if (!made.ok) throw new Error(made.problem);
  return { ...OFF, ...made.body, reason: null };
}

describe.each(ZONES)('a day without a midnight in $tz', ({ tz, before, eve, day, after }) => {
  const spans = [
    ['up to that day', before, day],
    ['up to its eve', before, eve],
    ['that day alone', day, day],
    ['from that day', day, after],
    ['around it', before, after],
  ] as const;

  it.each(spans)('a leave %s opens on the days that were typed', (_, from, to) => {
    const off = leave(from, to, tz);
    expect(wholeDaysZone(off, zonesOf(tz))).toBe(tz);
    expect(shownDraftOf(off, zonesOf(tz))).toMatchObject({ from, to });
  });

  it.each(spans)('a leave %s reads as those days', (_, from, to) => {
    const off = leave(from, to, tz);
    const text = formatTimeOff(off.starts_at, off.ends_at, { cycle: '12', locale, ...zonesOf(tz) });
    const shown = [...new Set([from, to])].map((date) => String(Number(date.slice(-2))));
    expect(text).not.toMatch(/:\d\d/);
    expect(text.match(/\d+/g)).toEqual(shown);
  });

  it('a changed first day alone keeps the end', () => {
    const off = leave(eve, day, tz);
    const draft = { ...shownDraftOf(off, zonesOf(tz)), from: before };
    expect(editedTimeOffBody(off, draft, zonesOf(tz))).toMatchObject({
      ok: true,
      body: { ends_at: off.ends_at },
    });
  });
});
