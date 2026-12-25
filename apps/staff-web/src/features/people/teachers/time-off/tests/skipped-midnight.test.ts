import { locale } from '@ab/web-kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CAIRO, OFF } from '@/features/people/teachers/time-off/testing/leave.fixtures';
import {
  editedTimeOffBody,
  formatTimeOff,
  shownDraftOf,
  toTimeOffBody,
  wholeDaysZone,
} from '@/features/people/teachers/time-off/time-off';

// Friday 30 April 2027 starts at 01:00 in Cairo: the clocks go forward at midnight.

const OFFICE = { tz: CAIRO, readerTz: 'Asia/Riyadh' };
const span = (starts_at: string, ends_at: string) => ({ starts_at, ends_at });

/** Saved as the form saves the days of the teacher. */
function typed(from: string, to = from) {
  const result = toTimeOffBody({ from, to, reason: '' }, CAIRO);
  if (!result.ok) throw new Error(result.problem);
  return span(result.body.starts_at, result.body.ends_at);
}
const BEFORE = typed('2027-04-25', '2027-04-29');
const FRIDAY = typed('2027-04-30');
const LAST_DAY = typed('2027-04-28', '2027-04-30');
/** The same Friday, ending with the midnight of Saturday. */
const TO_MIDNIGHT = { ...FRIDAY, ends_at: '2027-04-30T21:00:00.000Z' };

const read = (off: typeof FRIDAY, zones: object = OFFICE) =>
  formatTimeOff(off.starts_at, off.ends_at, { cycle: '12', locale, ...zones });
const draftOf = (off: typeof FRIDAY) => shownDraftOf({ ...off, reason: null }, OFFICE);

const days = (from: string, to = from) => ({ from, to });
const WHOLE = [
  ['up to the day before', BEFORE, { ...days('2027-04-25', '2027-04-29'), text: /25.*29 أبريل$/ }],
  ['on that day alone', FRIDAY, { ...days('2027-04-30'), text: /30 أبريل$/ }],
  ['with it at the end', LAST_DAY, { ...days('2027-04-28', '2027-04-30'), text: /28.*30 أبريل$/ }],
  ['that ends with its midnight', TO_MIDNIGHT, { ...days('2027-04-30'), text: /30 أبريل$/ }],
] as const;

describe('a leave beside a day that has no midnight (docs/81 §5)', () => {
  it('is written from 01:00, and one of that day alone ends at 01:00 too', () => {
    expect(BEFORE).toEqual(span('2027-04-24T22:00:00.000Z', '2027-04-29T22:00:00.000Z'));
    expect(FRIDAY).toEqual(span('2027-04-29T22:00:00.000Z', '2027-04-30T22:00:00.000Z'));
  });

  it.each(WHOLE)('%s is whole days', (_, off, { text, ...shown }) => {
    expect(wholeDaysZone(off, OFFICE)).toBe(CAIRO);
    expect(read(off)).toMatch(text);
    expect(read(off)).not.toMatch(/:00|مايو/);
    expect(draftOf(off)).toMatchObject(shown);
  });

  it('reads the same for a reader in Cairo when the zone of the teacher is not known', () => {
    expect(wholeDaysZone(FRIDAY, { readerTz: CAIRO })).toBe(CAIRO);
  });

  it.each([
    ['from nine o’clock', span('2027-04-29T07:00:00.000Z', FRIDAY.starts_at)],
    ['to three o’clock', span(FRIDAY.starts_at, '2027-04-30T12:00:00.000Z')],
    ['from one to one on other days', span('2027-01-16T23:00:00.000Z', '2027-01-17T23:00:00.000Z')],
    ['to one o’clock on another day', span(BEFORE.starts_at, '2027-04-27T23:00:00.000Z')],
  ])('%s it has hours', (_, off) => {
    expect(wholeDaysZone(off, OFFICE)).toBeNull();
    expect(read(off)).toMatch(/:00/);
  });
});

describe('changing such a leave', () => {
  const edit = (off: typeof FRIDAY, patch: object) =>
    editedTimeOffBody({ ...OFF, ...off, reason: null }, { ...draftOf(off), ...patch }, OFFICE);

  it('an earlier first day alone keeps the end', () => {
    expect(edit(FRIDAY, { from: '2027-04-29' })).toMatchObject({
      ok: true,
      body: span('2027-04-28T22:00:00.000Z', FRIDAY.ends_at),
    });
  });

  it('a later last day alone keeps the start', () => {
    expect(edit(FRIDAY, { to: '2027-05-01' })).toMatchObject({
      ok: true,
      body: span(FRIDAY.starts_at, '2027-05-01T21:00:00.000Z'),
    });
  });

  it.each(WHOLE)('a new reason alone keeps both edges of one %s', (_, off) => {
    expect(edit(off, { reason: 'سفر' })).toMatchObject({ ok: true, body: off });
  });
});

describe('while the leave part is off', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('the text is the one from before the part', () => {
    vi.stubEnv('TZ', CAIRO);
    expect(read(BEFORE, {})).toMatch(/12:00 ص.*1:00 ص$/);
    expect(read(FRIDAY, {})).toMatch(/1:00 ص.*1:00 ص$/);
  });
});

describe('one hour after the midnight of the next day', () => {
  // The first edge starts a day, and the second is where the form ends the day before it.
  const HOUR = span('2027-04-30T21:00:00.000Z', '2027-04-30T22:00:00.000Z');

  it('has hours, and its days do not run backwards', () => {
    expect(wholeDaysZone(HOUR, OFFICE)).toBeNull();
    expect(read(HOUR)).toMatch(/\d:00/);
    expect(draftOf(HOUR)).toMatchObject(days('2027-05-01'));
  });

  it.each([
    ['of the teacher', OFFICE],
    ['of the reader', { tz: 'Asia/Riyadh', readerTz: CAIRO }],
  ])('in the zone %s it takes a new reason and keeps its hour', (_whose, zones) => {
    const off = { ...OFF, ...HOUR };
    const draft = { ...shownDraftOf(off, zones), reason: 'سفر' };
    expect(editedTimeOffBody(off, draft, zones)).toEqual({
      ok: true,
      body: { ...HOUR, reason: 'سفر' },
    });
  });
});
