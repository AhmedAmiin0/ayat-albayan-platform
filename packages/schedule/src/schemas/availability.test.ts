import { describe, expect, it } from 'vitest';
import {
  availabilityReplaceSchema,
  availabilitySlotSchema,
  timeOffCreateSchema,
} from './availability';

const slot = { weekday: 6, start_time: '16:00', end_time: '18:30', tz: 'Africa/Cairo' };
const problems = (over: object): string[] => {
  const parsed = availabilitySlotSchema.safeParse({ ...slot, ...over });
  return (parsed.error?.issues ?? []).map((i) => i.path.join('.'));
};

describe('availabilitySlotSchema (R-TCH-02)', () => {
  it('is a weekday from Sunday (0) to Saturday (6) with a start, an end and a zone', () => {
    expect(availabilitySlotSchema.parse(slot)).toEqual(slot);
    expect([-1, 0, 6, 7].map((weekday) => problems({ weekday }))).toEqual([
      ['weekday'],
      [],
      [],
      ['weekday'],
    ]);
    expect(problems({ tz: 'Mars/Base' })).toEqual(['tz']);
    expect(problems({ start_time: '4pm' })).toContain('start_time');
  });

  it('ends after it starts', () => {
    const parsed = availabilitySlotSchema.safeParse({ ...slot, end_time: '16:00' });
    expect(parsed.error?.issues).toMatchObject([
      { path: ['end_time'], message: 'end_before_start' },
    ]);
  });

  it('a whole week is replaced at once, an empty one included', () => {
    expect(availabilityReplaceSchema.parse({ slots: [slot] })).toEqual({ slots: [slot] });
    expect(availabilityReplaceSchema.safeParse({ slots: [] }).success).toBe(true);
    expect(availabilityReplaceSchema.safeParse({}).success).toBe(false);
  });
});

describe('timeOffCreateSchema', () => {
  const off = { starts_at: '2026-10-05T10:00:00+03:00', ends_at: '2026-10-05T08:00:00Z' };

  it('compares the instants, not the written hours', () => {
    expect(timeOffCreateSchema.safeParse(off).success).toBe(true);
  });

  it('refuses an end at or before the start', () => {
    const parsed = timeOffCreateSchema.safeParse({ ...off, ends_at: '2026-10-05T07:00:00Z' });
    expect(parsed.error?.issues).toMatchObject([
      { path: ['ends_at'], message: 'end_before_start' },
    ]);
  });

  it('refuses a time without a zone', () => {
    expect(timeOffCreateSchema.safeParse({ ...off, ends_at: '2026-10-05T12:00:00' }).success).toBe(
      false,
    );
  });
});
