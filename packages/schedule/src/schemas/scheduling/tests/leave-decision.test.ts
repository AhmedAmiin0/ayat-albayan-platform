import { describe, expect, it } from 'vitest';
import { cancelRequestSchema, rescheduleRequestSchema } from '../scheduling';

const LEAVE = 'a1000000-0000-4000-8000-000000000001';
const AT = '2027-01-18T14:00:00.000Z';

describe('a decision sent from the page of a leave (docs/81 §5.3)', () => {
  it('names the leave and the start it was read with', () => {
    const body = { scope: 'one', startsAt: AT, expectedStartsAt: AT, timeOffId: LEAVE };
    expect(rescheduleRequestSchema.parse(body)).toMatchObject(body);
    const seen = { timeOffId: LEAVE, expectedStartsAt: AT };
    const cancel = { scope: 'one', by: 'teacher', reason: 'إجازة', ...seen };
    expect(cancelRequestSchema.parse(cancel)).toEqual(cancel);
  });

  it('a cancel from an app that names no hour is served too', () => {
    const cancel = { scope: 'one', by: 'teacher', reason: 'إجازة', timeOffId: LEAVE };
    expect(cancelRequestSchema.parse(cancel)).toEqual(cancel);
  });

  it('a move from the schedule names neither', () => {
    expect(rescheduleRequestSchema.safeParse({ scope: 'one', startsAt: AT }).success).toBe(true);
  });

  it('a leave and its hour answer for one lesson: neither can end the series', () => {
    const cancel = { scope: 'rule', by: 'teacher', reason: 'إجازة' };
    expect(cancelRequestSchema.safeParse(cancel).success).toBe(true);
    const seen = { timeOffId: LEAVE, expectedStartsAt: AT };
    const fromLeave = cancelRequestSchema.safeParse({ ...cancel, ...seen });
    const paths = fromLeave.error?.issues.map((issue) => issue.path);
    expect(paths).toEqual([['timeOffId'], ['expectedStartsAt']]);
  });

  it('a leave that is no id is refused', () => {
    const body = { scope: 'one', startsAt: AT, timeOffId: 'monday' };
    expect(rescheduleRequestSchema.safeParse(body).success).toBe(false);
  });
});
