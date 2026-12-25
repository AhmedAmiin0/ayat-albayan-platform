import { locale } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import {
  CAIRO,
  HOURS,
  OFF,
  RIYADH_DAYS,
} from '@/features/people/teachers/time-off/testing/leave.fixtures';
import {
  formatTimeOff,
  shownDraftOf,
  wholeDaysZone,
} from '@/features/people/teachers/time-off/time-off';

const RIYADH = 'Asia/Riyadh';
const OFFICE = { tz: CAIRO, readerTz: RIYADH };

describe('the zone whose whole days an entry is (docs/81 §5)', () => {
  it.each([
    ['the teacher’s when it is whole days there', OFF, CAIRO],
    ['the reader’s when it is whole days only there', RIYADH_DAYS, RIYADH],
    ['none when it has hours in both', HOURS, null],
    ['none when only one edge is a midnight', { ...OFF, ends_at: HOURS.ends_at }, null],
  ])('%s', (_, span, expected) => {
    expect(wholeDaysZone(span, OFFICE)).toBe(expected);
  });

  it('is the reader’s when the zone of the teacher is not known', () => {
    expect(wholeDaysZone(RIYADH_DAYS, { readerTz: RIYADH })).toBe(RIYADH);
    expect(wholeDaysZone(OFF, { readerTz: RIYADH })).toBeNull();
  });

  it('without a zone it is the browser’s own, as before the leave part', () => {
    const midnight = (day: number) => new Date(2027, 0, day).toISOString();
    const own = Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(wholeDaysZone({ starts_at: midnight(17), ends_at: midnight(20) }, {})).toBe(own);
  });
});

describe('the text and the form follow it', () => {
  const text = ({ starts_at, ends_at }: typeof HOURS) =>
    formatTimeOff(starts_at, ends_at, { cycle: '12', locale, ...OFFICE });

  it('whole days have no hours, hours are the reader’s own', () => {
    expect(text(RIYADH_DAYS)).toMatch(/17.*19 يناير$/);
    expect(text(RIYADH_DAYS)).not.toMatch(/:00/);
    expect(text(HOURS)).toMatch(/10:00 ص.*2:00 م$/);
  });

  it('the form opens on the days the row shows', () => {
    const days = { from: '2027-01-17', to: '2027-01-19' };
    expect(shownDraftOf({ ...RIYADH_DAYS, reason: null }, OFFICE)).toMatchObject(days);
    expect(shownDraftOf(OFF, OFFICE)).toMatchObject(days);
  });

  it('an entry with hours opens on the days they are for the teacher', () => {
    const late = { starts_at: '2027-01-24T21:30:00.000Z', ends_at: '2027-01-24T23:00:00.000Z' };
    const draft = shownDraftOf({ ...late, reason: null }, OFFICE);
    expect(draft).toMatchObject({ from: '2027-01-24', to: '2027-01-25' });
  });
});
