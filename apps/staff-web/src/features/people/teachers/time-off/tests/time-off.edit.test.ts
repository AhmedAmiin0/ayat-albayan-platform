import { timeOffFixture } from '@ab/shared/testing';
import { locale, t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import {
  editedTimeOffBody,
  formatTimeOff,
  timeOffDraftOf,
} from '@/features/people/teachers/time-off/time-off';

const CAIRO = 'Africa/Cairo';
/** 17 to 19 January 2027 in Cairo (UTC+2). */
const OFF = timeOffFixture({
  starts_at: '2027-01-16T22:00:00.000Z',
  ends_at: '2027-01-19T22:00:00.000Z',
  reason: 'سفر',
});

describe('days off in the zone of the teacher (docs/81 §5)', () => {
  it('whole days there read as days, wherever the reader sits', () => {
    const text = formatTimeOff(OFF.starts_at, OFF.ends_at, { cycle: '12', locale, tz: CAIRO });
    expect(text).toContain('17');
    expect(text).toContain('19');
    expect(text).not.toMatch(/12:00|1:00/);
  });

  it('opens an existing entry as its first and last day, with its reason', () => {
    expect(timeOffDraftOf(OFF, CAIRO)).toEqual({
      from: '2027-01-17',
      to: '2027-01-19',
      reason: 'سفر',
    });
    expect(timeOffDraftOf({ ...OFF, reason: null }, CAIRO).reason).toBe('');
  });
});

describe('editing days off', () => {
  const edit = (patch: { from?: string; to?: string; reason?: string }, off = OFF) =>
    editedTimeOffBody(off, { ...timeOffDraftOf(off, CAIRO), ...patch }, { tz: CAIRO });

  it('a shorter leave ends the day after its new last day', () => {
    expect(edit({ to: '2027-01-18' })).toEqual({
      ok: true,
      body: {
        starts_at: OFF.starts_at,
        ends_at: '2027-01-18T22:00:00.000Z',
        reason: 'سفر',
      },
    });
  });

  it('one changed day sends both as the form shows them, also of an entry typed elsewhere', () => {
    const riyadh = 'Asia/Riyadh';
    const shown = timeOffDraftOf(OFF, riyadh);
    expect(shown).toMatchObject({ from: '2027-01-17', to: '2027-01-20' });
    expect(editedTimeOffBody(OFF, { ...shown, from: '2027-01-18' }, { tz: riyadh })).toEqual({
      ok: true,
      body: {
        starts_at: '2027-01-17T21:00:00.000Z',
        ends_at: '2027-01-20T21:00:00.000Z',
        reason: 'سفر',
      },
    });
  });

  it('a new reason alone keeps the hours: a leave entered with times is not widened', () => {
    const timed = { ...OFF, starts_at: '2027-01-17T10:00:00.000Z' };
    const result = edit({ reason: 'ظرف عائلي' }, timed);
    expect(result).toEqual({
      ok: true,
      body: { starts_at: timed.starts_at, ends_at: timed.ends_at, reason: 'ظرف عائلي' },
    });
  });

  it('refuses a last day before the first, and an empty day', () => {
    expect(edit({ to: '2027-01-10' })).toEqual({ ok: false, error: t.common.endBeforeStart });
    expect(edit({ from: '' })).toEqual({ ok: false, error: t.common.required });
  });
});
