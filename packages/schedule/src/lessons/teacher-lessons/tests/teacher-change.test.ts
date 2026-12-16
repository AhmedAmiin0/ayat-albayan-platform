import { describe, expect, it } from 'vitest';
import { teacherChangeRefusal, teacherRescheduleSchema } from '..';

const START = '2026-10-04T14:00:00Z';
const at = (iso: string) => new Date(iso);

describe('teacherChangeRefusal (docs/72 Part 7 item 1)', () => {
  it('lets an open lesson change until the instant before its start', () => {
    expect(
      teacherChangeRefusal(
        { status: 'scheduled', starts_at: START },
        at('2026-10-04T13:59:59.999Z'),
      ),
    ).toBeNull();
    expect(
      teacherChangeRefusal({ status: 'confirmed', starts_at: START }, at('2026-10-01T00:00:00Z')),
    ).toBeNull();
  });

  it('refuses it from the start instant on', () => {
    expect(teacherChangeRefusal({ status: 'scheduled', starts_at: START }, at(START))).toBe(
      'started',
    );
    expect(
      teacherChangeRefusal({ status: 'confirmed', starts_at: START }, at('2026-10-05T00:00:00Z')),
    ).toBe('started');
  });

  it('refuses a closed lesson first, even before its start', () => {
    const before = at('2026-10-01T00:00:00Z');
    for (const status of ['completed', 'cancelled_by_teacher', 'rescheduled', 'excused'] as const) {
      expect(teacherChangeRefusal({ status, starts_at: START }, before)).toBe('closed');
      expect(teacherChangeRefusal({ status, starts_at: START }, at(START))).toBe('closed');
    }
  });
});

describe('teacherRescheduleSchema', () => {
  const startsAt = '2026-10-05T14:00:00Z';

  it('takes a new start and an optional reason', () => {
    expect(teacherRescheduleSchema.parse({ startsAt })).toEqual({ startsAt });
    expect(teacherRescheduleSchema.parse({ startsAt, reason: ' سفر ' })).toEqual({
      startsAt,
      reason: 'سفر',
    });
  });

  it('refuses another teacher, a clash override, a blank reason or a free-text time', () => {
    const bad = [
      { startsAt, teacherId: '00000000-0000-4000-8000-000000000001' },
      { startsAt, override: { reason: 'x' } },
      { startsAt, reason: '  ' },
      { startsAt: 'tomorrow 5pm' },
      {},
    ];
    const parsed = bad.map((b) => teacherRescheduleSchema.safeParse(b).success);
    expect(parsed).toEqual(bad.map(() => false));
  });
});
