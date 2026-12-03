import { describe, expect, it } from 'vitest';
import { ApiError, t, locale } from '@ab/web-kit';
import {
  dayText,
  lengthText,
  lockedText,
  payoutLock,
  wasText,
  whenWithLength,
} from './edit-time-text';

/** The cycle the suite reads times in (test-setup saves 24 h). */
const C24 = { cycle: '24', locale, tz: 'Asia/Riyadh' } as const;

describe('edit-time wording (R-SCH-11)', () => {
  it('a named length reads as usual, an odd migrated one keeps its unit', () => {
    expect(lengthText(45)).toBe(t.enums.duration['45']);
    expect(lengthText(40)).toBe(t.lessons.timeEdit.durationOther.replace('{n}', '40'));
    expect(whenWithLength('2026-10-06T13:00:00.000Z', 40, C24)).toContain(lengthText(40));
  });

  it('reads the times in the zone it is given', () => {
    expect(whenWithLength('2026-10-06T13:00:00.000Z', 40, C24)).toContain('16:00');
    expect(whenWithLength('2026-10-06T13:00:00.000Z', 40, { ...C24, tz: 'UTC' })).toContain('13:00');
    const was = { was: { starts_at: '2026-10-06T13:00:00.000Z' } };
    expect(wasText(was, C24)).toContain('16:00');
    expect(wasText(was, { ...C24, tz: 'UTC' })).toContain('13:00');
  });

  it('names the locked month and its status from the 409 body', () => {
    const lock = payoutLock(new ApiError(409, { code: 'payout_locked', month: '2026-09', status: 'approved' }));
    expect(lock).toEqual({ month: '2026-09', status: 'approved' });
    const text = lockedText({ month: '2026-09', status: 'approved' });
    expect(text).toContain('2026');
    expect(text).toContain(t.enums.payoutStatus.approved);
    expect(payoutLock(new Error('x'))).toBeNull();
  });

  it('names a picked day by its weekday first', () => {
    expect(dayText('2026-10-05')).toMatch(new RegExp(`^${t.enums.weekday[1]} \\S`));
    expect(dayText('2026-10-10')).toMatch(new RegExp(`^${t.enums.weekday[6]} \\S`));
  });
});
